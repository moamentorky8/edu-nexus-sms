"use server";

import { revalidatePath } from "next/cache";
import type { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  UnauthorizedError,
  requireAdmin,
  requirePermission,
  requireSuperAdmin,
  type AdminContext,
} from "@/lib/security/admin-guard";
import { isSubjectAssignedToGrade } from "@/lib/academics/grade-subjects";
import { recordAuditLog } from "@/lib/security/audit-log";
import { PUBLIC_ERROR_MESSAGES, logServerError } from "@/lib/security/logger";
import { type PermissionKey } from "@/lib/security/permissions";
import { rateLimit } from "@/lib/security/rate-limit";
import {
  adminUserRowSchema,
  assignTeacherClassSubjectSchema,
  createUserWithPermissionsSchema,
  deleteUserOutputSchema,
  recordIdSchema,
  toggleUserSuspensionSchema,
  updateParentStudentsSchema,
  updatePermissionsOutputSchema,
  updateStudentClassSchema,
  updateUserPermissionsSchema,
  userIdSchema,
  validateOutput,
} from "@/lib/security/validation";
import type { UserRole } from "@/types/database";

export type AdminUserRow = z.infer<typeof adminUserRowSchema>;

export interface ClassSelectOption {
  id: string;
  name: string;
  grade_id: string | null;
  grade_name: string;
  academic_year_name: string;
  label: string;
}

export interface SubjectSelectOption {
  id: string;
  code: string;
  name: string;
  is_graded: boolean;
  assigned_grade_ids: string[];
}

export interface StudentSelectOption {
  id: string;
  full_name: string;
  class_label: string | null;
}

export interface CreateUserInput {
  full_name: string;
  email: string;
  password: string;
  phone?: string | null;
  role: UserRole;
  permissions: PermissionKey[];
  class_id?: string | null;
  student_ids?: string[];
}

type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };

async function assertAdminActionAccess(): Promise<
  { ok: true; admin: AdminContext } | { ok: false; error: string }
> {
  try {
    const admin = await requirePermission("manage_users");

    const rateResult = await rateLimit({
      key: "admin_users_mutation",
      identifier: admin.userId,
      limit: 30,
      windowMs: 60_000,
    });

    if (!rateResult.success) {
      return { ok: false, error: PUBLIC_ERROR_MESSAGES.RATE_LIMITED };
    }

    return { ok: true, admin };
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return {
        ok: false,
        error:
          error.statusCode === 403
            ? PUBLIC_ERROR_MESSAGES.FORBIDDEN
            : PUBLIC_ERROR_MESSAGES.UNAUTHORIZED,
      };
    }
    throw error;
  }
}

function normalizeCreateUserPayload(input: FormData | CreateUserInput) {
  if (input instanceof FormData) {
    return {
      full_name: String(input.get("full_name") ?? ""),
      email: String(input.get("email") ?? ""),
      password: String(input.get("password") ?? ""),
      phone: input.get("phone") ? String(input.get("phone")) : null,
      role: String(input.get("role") ?? ""),
      permissions: input.getAll("permissions").map(String),
      class_id: input.get("class_id") ? String(input.get("class_id")) : null,
      student_ids: input.getAll("student_ids").map(String),
    };
  }
  return input;
}

export async function createUserAction(
  input: FormData | CreateUserInput
): Promise<ActionResult<AdminUserRow>> {
  try {
    const authCheck = await assertAdminActionAccess();
    if (!authCheck.ok) {
      return authCheck;
    }

    const parsed = createUserWithPermissionsSchema.safeParse(
      normalizeCreateUserPayload(input)
    );
    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ??
          PUBLIC_ERROR_MESSAGES.VALIDATION_FAILED,
      };
    }

    const {
      full_name,
      email,
      password,
      phone,
      role,
      permissions,
      class_id,
      student_ids,
    } = parsed.data;

    if (
      role === "super_admin" &&
      authCheck.admin.role !== "super_admin"
    ) {
      return {
        ok: false,
        error: "إنشاء حساب سوبر أدمن متاح فقط لحسابات السوبر أدمن",
      };
    }

    const supabaseAdmin = createAdminClient();
    const { data: createdAuth, error: authError } =
      await supabaseAdmin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { full_name },
      });

    if (authError || !createdAuth.user) {
      const errorMessage = authError?.message?.toLowerCase() ?? "";
      if (
        errorMessage.includes("already") ||
        errorMessage.includes("registered") ||
        errorMessage.includes("exists")
      ) {
        return { ok: false, error: "هذا البريد الإلكتروني مسجل مسبقاً" };
      }

      logServerError("adminUsers.createAuthUser", authError, {
        adminId: authCheck.admin.userId,
      });
      return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
    }

    const newUserId = createdAuth.user.id;
    const studentClassId = role === "student" ? (class_id ?? null) : null;

    const { data: insertedProfile, error: profileError } = await supabaseAdmin
      .from("profiles")
      .insert({
        id: newUserId,
        full_name,
        role,
        phone: phone || null,
        class_id: studentClassId,
        permissions,
      })
      .select("id, full_name, role, phone, class_id, permissions, created_at")
      .single();

    if (profileError || !insertedProfile) {
      logServerError("adminUsers.insertProfile", profileError, {
        adminId: authCheck.admin.userId,
        targetUserId: newUserId,
      });
      await supabaseAdmin.auth.admin.deleteUser(newUserId).catch((err) => {
        logServerError("adminUsers.rollbackAuthUser", err, {
          targetUserId: newUserId,
        });
      });
      return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
    }

    let linkedStudentIds: string[] = [];
    let linkedStudentNames: string[] = [];

    if (role === "parent" && student_ids.length > 0) {
      const uniqueStudentIds = Array.from(new Set(student_ids));
      const { error: linkError } = await supabaseAdmin
        .from("parent_student")
        .insert(
          uniqueStudentIds.map((studentId) => ({
            parent_id: newUserId,
            student_id: studentId,
          }))
        );

      if (linkError) {
        logServerError("adminUsers.linkParentStudents", linkError, {
          adminId: authCheck.admin.userId,
          parentId: newUserId,
        });
        await supabaseAdmin.auth.admin.deleteUser(newUserId).catch((err) => {
          logServerError("adminUsers.rollbackAuthUserAfterLink", err, {
            targetUserId: newUserId,
          });
        });
        return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
      }

      const { data: linkedProfiles } = await supabaseAdmin
        .from("profiles")
        .select("id, full_name")
        .in("id", uniqueStudentIds);

      linkedStudentIds = uniqueStudentIds;
      linkedStudentNames = (linkedProfiles ?? []).map((p) => p.full_name);
    }

    let classLabel: string | null = null;
    if (studentClassId) {
      const { data: classRow } = await supabaseAdmin
        .from("classes")
        .select("name, grades(name)")
        .eq("id", studentClassId)
        .single();

      if (classRow) {
        const gradeRel = Array.isArray(classRow.grades)
          ? classRow.grades[0]
          : classRow.grades;
        classLabel = gradeRel?.name
          ? `${gradeRel.name} - ${classRow.name}`
          : classRow.name;
      }
    }

    const safeUser = validateOutput(adminUserRowSchema, {
      ...insertedProfile,
      is_suspended: false,
      email: createdAuth.user.email ?? email,
      class_label: classLabel,
      linked_student_ids: linkedStudentIds,
      linked_student_names: linkedStudentNames,
      teacher_assignments: [],
    });

    await recordAuditLog({
      actorId: authCheck.admin.userId,
      actorEmail: authCheck.admin.email,
      action: "CREATE_USER",
      targetUserId: safeUser.id,
      targetEmail: safeUser.email,
      details: {
        full_name: safeUser.full_name,
        role: safeUser.role,
      },
    });

    revalidatePath("/admin/users");
    revalidatePath("/admin/audit-logs");
    revalidatePath("/admin");

    return { ok: true, data: safeUser };
  } catch (error) {
    logServerError("adminUsers.createUserAction", error);
    return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
  }
}

export async function updateUserPermissionsAction(
  userId: string,
  permissions: PermissionKey[]
): Promise<ActionResult<{ userId: string; permissions: PermissionKey[] }>> {
  try {
    const authCheck = await assertAdminActionAccess();
    if (!authCheck.ok) {
      return authCheck;
    }

    const parsed = updateUserPermissionsSchema.safeParse({
      userId,
      permissions,
    });
    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ??
          PUBLIC_ERROR_MESSAGES.VALIDATION_FAILED,
      };
    }

    const supabaseAdmin = createAdminClient();
    const { data: updatedProfile, error: updateError } = await supabaseAdmin
      .from("profiles")
      .update({ permissions: parsed.data.permissions })
      .eq("id", parsed.data.userId)
      .select("id, permissions")
      .single();

    if (updateError || !updatedProfile) {
      logServerError("adminUsers.updatePermissions", updateError, {
        adminId: authCheck.admin.userId,
        targetUserId: parsed.data.userId,
      });
      return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
    }

    const safeOutput = validateOutput(updatePermissionsOutputSchema, {
      userId: updatedProfile.id,
      permissions: updatedProfile.permissions ?? [],
    });

    revalidatePath("/admin/users");

    return { ok: true, data: safeOutput };
  } catch (error) {
    logServerError("adminUsers.updateUserPermissionsAction", error);
    return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
  }
}

export async function updateStudentClassAction(
  studentId: string,
  classId: string
): Promise<
  ActionResult<{ studentId: string; classId: string; classLabel: string }>
> {
  try {
    const authCheck = await assertAdminActionAccess();
    if (!authCheck.ok) return authCheck;

    const parsed = updateStudentClassSchema.safeParse({ studentId, classId });
    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ??
          PUBLIC_ERROR_MESSAGES.VALIDATION_FAILED,
      };
    }

    const supabaseAdmin = createAdminClient();
    const { data: classRow, error: classError } = await supabaseAdmin
      .from("classes")
      .select("id, name, grades(name)")
      .eq("id", parsed.data.classId)
      .single();

    if (classError || !classRow) {
      return { ok: false, error: "الفصل الدراسي المحدد غير موجود" };
    }

    const { error: updateError } = await supabaseAdmin
      .from("profiles")
      .update({ class_id: parsed.data.classId })
      .eq("id", parsed.data.studentId)
      .eq("role", "student");

    if (updateError) {
      logServerError("adminUsers.updateStudentClass", updateError, {
        adminId: authCheck.admin.userId,
        studentId: parsed.data.studentId,
      });
      return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
    }

    const gradeRel = Array.isArray(classRow.grades)
      ? classRow.grades[0]
      : classRow.grades;
    const classLabel = gradeRel?.name
      ? `${gradeRel.name} - ${classRow.name}`
      : classRow.name;

    revalidatePath("/admin/users");
    revalidatePath("/teacher/attendance");
    revalidatePath("/teacher/grades");

    return {
      ok: true,
      data: {
        studentId: parsed.data.studentId,
        classId: parsed.data.classId,
        classLabel,
      },
    };
  } catch (error) {
    logServerError("adminUsers.updateStudentClassAction", error);
    return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
  }
}

export async function updateParentStudentsAction(
  parentId: string,
  studentIds: string[]
): Promise<
  ActionResult<{
    parentId: string;
    studentIds: string[];
    studentNames: string[];
  }>
> {
  try {
    const authCheck = await assertAdminActionAccess();
    if (!authCheck.ok) return authCheck;

    const parsed = updateParentStudentsSchema.safeParse({
      parentId,
      studentIds,
    });
    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ??
          PUBLIC_ERROR_MESSAGES.VALIDATION_FAILED,
      };
    }

    const supabaseAdmin = createAdminClient();
    const { error: deleteError } = await supabaseAdmin
      .from("parent_student")
      .delete()
      .eq("parent_id", parsed.data.parentId);

    if (deleteError) {
      logServerError("adminUsers.clearParentStudents", deleteError, {
        parentId: parsed.data.parentId,
      });
      return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
    }

    let studentNames: string[] = [];
    if (parsed.data.studentIds.length > 0) {
      const { error: insertError } = await supabaseAdmin
        .from("parent_student")
        .insert(
          parsed.data.studentIds.map((studentId) => ({
            parent_id: parsed.data.parentId,
            student_id: studentId,
          }))
        );

      if (insertError) {
        logServerError("adminUsers.insertParentStudents", insertError, {
          parentId: parsed.data.parentId,
        });
        return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
      }

      const { data: studentProfiles } = await supabaseAdmin
        .from("profiles")
        .select("full_name")
        .in("id", parsed.data.studentIds);

      studentNames = (studentProfiles ?? []).map((s) => s.full_name);
    }

    revalidatePath("/admin/users");

    return {
      ok: true,
      data: {
        parentId: parsed.data.parentId,
        studentIds: parsed.data.studentIds,
        studentNames,
      },
    };
  } catch (error) {
    logServerError("adminUsers.updateParentStudentsAction", error);
    return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
  }
}

export async function assignTeacherClassSubjectAction(input: {
  teacherId: string;
  classId: string;
  subjectId: string;
}): Promise<
  ActionResult<{
    id: string;
    class_id: string;
    subject_id: string;
    label: string;
  }>
> {
  try {
    const authCheck = await assertAdminActionAccess();
    if (!authCheck.ok) return authCheck;

    const parsed = assignTeacherClassSubjectSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ??
          PUBLIC_ERROR_MESSAGES.VALIDATION_FAILED,
      };
    }

    const supabaseAdmin = createAdminClient();
    const [classRes, subjectRes, teacherRes, existingRes] = await Promise.all([
      supabaseAdmin
        .from("classes")
        .select("id, name, grade_id, grades(name)")
        .eq("id", parsed.data.classId)
        .single(),
      supabaseAdmin
        .from("subjects")
        .select("id, name")
        .eq("id", parsed.data.subjectId)
        .single(),
      supabaseAdmin
        .from("profiles")
        .select("id, role")
        .eq("id", parsed.data.teacherId)
        .single(),
      supabaseAdmin
        .from("class_subjects")
        .select("id, teacher_id")
        .eq("class_id", parsed.data.classId)
        .eq("subject_id", parsed.data.subjectId)
        .maybeSingle(),
    ]);

    if (classRes.error || !classRes.data || !classRes.data.grade_id) {
      return { ok: false, error: "الفصل المحدد غير موجود" };
    }
    if (subjectRes.error || !subjectRes.data) {
      return { ok: false, error: "المادة المحددة غير موجودة" };
    }
    const gradeLinkCheck = await isSubjectAssignedToGrade(
      supabaseAdmin,
      classRes.data.grade_id,
      parsed.data.subjectId
    );
    if (!gradeLinkCheck.ok) {
      return { ok: false, error: gradeLinkCheck.error };
    }
    if (
      teacherRes.error ||
      !teacherRes.data ||
      teacherRes.data.role !== "teacher"
    ) {
      return { ok: false, error: "المدرس المحدد غير صالح" };
    }

    if (existingRes.data?.teacher_id === parsed.data.teacherId) {
      return {
        ok: false,
        error: "تم تعيين هذا الفصل وهذه المادة للمدرس مسبقاً",
      };
    }

    let assignmentId = "";
    if (existingRes.data) {
      const { data: updated, error: updateErr } = await supabaseAdmin
        .from("class_subjects")
        .update({ teacher_id: parsed.data.teacherId })
        .eq("id", existingRes.data.id)
        .select("id")
        .single();

      if (updateErr || !updated) {
        logServerError("adminUsers.reassignClassSubject", updateErr);
        return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
      }
      assignmentId = updated.id;
    } else {
      const { data: inserted, error: insertErr } = await supabaseAdmin
        .from("class_subjects")
        .insert({
          class_id: parsed.data.classId,
          subject_id: parsed.data.subjectId,
          teacher_id: parsed.data.teacherId,
        })
        .select("id")
        .single();

      if (insertErr || !inserted) {
        logServerError("adminUsers.insertClassSubject", insertErr);
        return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
      }
      assignmentId = inserted.id;
    }

    const gradeRel = Array.isArray(classRes.data.grades)
      ? classRes.data.grades[0]
      : classRes.data.grades;
    const classTitle = gradeRel?.name
      ? `${gradeRel.name} - ${classRes.data.name}`
      : classRes.data.name;

    revalidatePath("/admin/users");
    revalidatePath("/admin/academics");
    revalidatePath("/teacher");
    revalidatePath("/teacher/assignments");
    revalidatePath("/teacher/lessons");
    revalidatePath("/teacher/attendance");
    revalidatePath("/teacher/grades");

    return {
      ok: true,
      data: {
        id: assignmentId,
        class_id: parsed.data.classId,
        subject_id: parsed.data.subjectId,
        label: `${subjectRes.data.name} (${classTitle})`,
      },
    };
  } catch (error) {
    logServerError("adminUsers.assignTeacherClassSubjectAction", error);
    return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
  }
}

export async function removeTeacherClassSubjectAction(
  classSubjectId: string,
  teacherId: string
): Promise<ActionResult<{ id: string }>> {
  try {
    const authCheck = await assertAdminActionAccess();
    if (!authCheck.ok) return authCheck;

    const parsedCsId = recordIdSchema.safeParse(classSubjectId);
    const parsedTeacherId = userIdSchema.safeParse(teacherId);
    if (!parsedCsId.success || !parsedTeacherId.success) {
      return { ok: false, error: PUBLIC_ERROR_MESSAGES.VALIDATION_FAILED };
    }

    const supabaseAdmin = createAdminClient();
    const { error } = await supabaseAdmin
      .from("class_subjects")
      .update({ teacher_id: null })
      .eq("id", parsedCsId.data)
      .eq("teacher_id", parsedTeacherId.data);

    if (error) {
      logServerError("adminUsers.removeTeacherClassSubject", error, {
        classSubjectId: parsedCsId.data,
        teacherId: parsedTeacherId.data,
      });
      return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
    }

    revalidatePath("/admin/users");
    revalidatePath("/admin/academics");
    revalidatePath("/teacher");
    revalidatePath("/teacher/assignments");
    revalidatePath("/teacher/lessons");
    revalidatePath("/teacher/attendance");
    revalidatePath("/teacher/grades");

    return { ok: true, data: { id: parsedCsId.data } };
  } catch (error) {
    logServerError("adminUsers.removeTeacherClassSubjectAction", error);
    return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
  }
}

export async function toggleUserSuspensionAction(
  userId: string,
  isSuspended: boolean
): Promise<ActionResult<{ userId: string; isSuspended: boolean }>> {
  try {
    let admin: AdminContext;
    try {
      admin = await requireAdmin();
    } catch (error) {
      if (error instanceof UnauthorizedError) {
        return {
          ok: false,
          error:
            error.statusCode === 403
              ? PUBLIC_ERROR_MESSAGES.FORBIDDEN
              : PUBLIC_ERROR_MESSAGES.UNAUTHORIZED,
        };
      }
      throw error;
    }

    const rateResult = await rateLimit({
      key: "admin_users_suspend",
      identifier: admin.userId,
      limit: 30,
      windowMs: 60_000,
    });

    if (!rateResult.success) {
      return { ok: false, error: PUBLIC_ERROR_MESSAGES.RATE_LIMITED };
    }

    const parsed = toggleUserSuspensionSchema.safeParse({
      userId,
      isSuspended,
    });
    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ??
          PUBLIC_ERROR_MESSAGES.VALIDATION_FAILED,
      };
    }

    if (parsed.data.userId === admin.userId) {
      return {
        ok: false,
        error: "لا يمكنك إيقاف حسابك الشخصي أثناء تسجيل الدخول",
      };
    }

    const supabaseAdmin = createAdminClient();
    const [targetProfileRes, targetAuthRes] = await Promise.all([
      supabaseAdmin
        .from("profiles")
        .select("id, full_name, role")
        .eq("id", parsed.data.userId)
        .single(),
      supabaseAdmin.auth.admin.getUserById(parsed.data.userId),
    ]);

    if (targetProfileRes.error || !targetProfileRes.data) {
      return { ok: false, error: "المستخدم غير موجود" };
    }

    if (targetProfileRes.data.role === "super_admin") {
      return {
        ok: false,
        error: "لا يمكن إيقاف حساب سوبر أدمن",
      };
    }

    const { error: updateError } = await supabaseAdmin
      .from("profiles")
      .update({ is_suspended: parsed.data.isSuspended })
      .eq("id", parsed.data.userId);

    if (updateError) {
      if (updateError.code === "42703") {
        return {
          ok: false,
          error:
            "عمود is_suspended غير موجود بعد في Supabase. يرجى تشغيل ملف الهجرة أولاً.",
        };
      }
      logServerError("adminUsers.toggleSuspension", updateError, {
        adminId: admin.userId,
        targetUserId: parsed.data.userId,
      });
      return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
    }

    await recordAuditLog({
      actorId: admin.userId,
      actorEmail: admin.email,
      action: parsed.data.isSuspended ? "SUSPEND_USER" : "ACTIVATE_USER",
      targetUserId: parsed.data.userId,
      targetEmail: targetAuthRes.data?.user?.email ?? null,
      details: {
        full_name: targetProfileRes.data.full_name,
        role: targetProfileRes.data.role,
        is_suspended: parsed.data.isSuspended,
      },
    });

    revalidatePath("/admin/users");
    revalidatePath("/admin/audit-logs");

    return {
      ok: true,
      data: {
        userId: parsed.data.userId,
        isSuspended: parsed.data.isSuspended,
      },
    };
  } catch (error) {
    logServerError("adminUsers.toggleUserSuspensionAction", error);
    return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
  }
}

export async function deleteUserAction(
  userId: string
): Promise<ActionResult<{ userId: string }>> {
  try {
    let superAdmin: AdminContext;
    try {
      superAdmin = await requireSuperAdmin();
    } catch (error) {
      if (error instanceof UnauthorizedError) {
        return {
          ok: false,
          error:
            error.statusCode === 403
              ? "صلاحية الحذف النهائي متاحة للسوبر أدمن فقط"
              : PUBLIC_ERROR_MESSAGES.UNAUTHORIZED,
        };
      }
      throw error;
    }

    const parsedId = userIdSchema.safeParse(userId);
    if (!parsedId.success) {
      return {
        ok: false,
        error:
          parsedId.error.issues[0]?.message ??
          PUBLIC_ERROR_MESSAGES.VALIDATION_FAILED,
      };
    }

    if (parsedId.data === superAdmin.userId) {
      return {
        ok: false,
        error: "لا يمكنك حذف حسابك الشخصي أثناء تسجيل الدخول",
      };
    }

    const supabaseAdmin = createAdminClient();
    const { data: targetProfile } = await supabaseAdmin
      .from("profiles")
      .select("role")
      .eq("id", parsedId.data)
      .maybeSingle();

    if (targetProfile?.role === "super_admin") {
      return {
        ok: false,
        error: "لا يمكن حذف حساب سوبر أدمن",
      };
    }

    const { error: deleteError } = await supabaseAdmin.auth.admin.deleteUser(
      parsedId.data
    );

    if (deleteError) {
      logServerError("adminUsers.deleteAuthUser", deleteError, {
        adminId: superAdmin.userId,
        targetUserId: parsedId.data,
      });
      return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
    }

    const safeOutput = validateOutput(deleteUserOutputSchema, {
      userId: parsedId.data,
    });

    revalidatePath("/admin/users");
    revalidatePath("/admin/audit-logs");
    revalidatePath("/admin");

    return { ok: true, data: safeOutput };
  } catch (error) {
    logServerError("adminUsers.deleteUserAction", error);
    return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
  }
}
