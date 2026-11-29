"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  UnauthorizedError,
  requirePermission,
  type AuthenticatedProfile,
} from "@/lib/security/admin-guard";
import {
  isMissingGradeSubjectsTableError,
  isSubjectAssignedToGrade,
} from "@/lib/academics/grade-subjects";
import { PUBLIC_ERROR_MESSAGES, logServerError } from "@/lib/security/logger";
import { rateLimit } from "@/lib/security/rate-limit";
import {
  assignClassSubjectSchema,
  createAcademicYearSchema,
  createClassSchema,
  createGradeSchema,
  createSubjectSchema,
  recordIdSchema,
  syncGradeSubjectsSchema,
  toggleAcademicYearSchema,
  updateSubjectSchema,
} from "@/lib/security/validation";
import type { SubjectStage, SubjectTrack } from "@/lib/admin/academics-types";

type ActionResult<T = null> =
  | { ok: true; data?: T }
  | { ok: false; error: string };

async function assertAcademicsAccess(): Promise<
  { ok: true; user: AuthenticatedProfile } | { ok: false; error: string }
> {
  try {
    const user = await requirePermission("manage_academics");

    const rateResult = await rateLimit({
      key: "admin_academics_mutation",
      identifier: user.userId,
      limit: 60,
      windowMs: 60_000,
    });

    if (!rateResult.success) {
      return { ok: false, error: PUBLIC_ERROR_MESSAGES.RATE_LIMITED };
    }

    return { ok: true, user };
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

export async function createAcademicYear(input: {
  name: string;
  is_active: boolean;
}): Promise<ActionResult> {
  try {
    const auth = await assertAcademicsAccess();
    if (!auth.ok) return auth;

    const parsed = createAcademicYearSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ??
          PUBLIC_ERROR_MESSAGES.VALIDATION_FAILED,
      };
    }

    const supabase = await createClient();
    const { error } = await supabase.from("academic_years").insert({
      name: parsed.data.name,
      is_active: parsed.data.is_active,
    });

    if (error) {
      logServerError("academics.createAcademicYear", error, {
        userId: auth.user.userId,
      });
      return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
    }

    revalidatePath("/admin/academics");
    return { ok: true };
  } catch (error) {
    logServerError("academics.createAcademicYear.unexpected", error);
    return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
  }
}

export async function toggleAcademicYear(
  id: string,
  is_active: boolean
): Promise<ActionResult> {
  try {
    const auth = await assertAcademicsAccess();
    if (!auth.ok) return auth;

    const parsed = toggleAcademicYearSchema.safeParse({ id, is_active });
    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ??
          PUBLIC_ERROR_MESSAGES.VALIDATION_FAILED,
      };
    }

    const supabase = await createClient();
    const { error } = await supabase
      .from("academic_years")
      .update({ is_active: parsed.data.is_active })
      .eq("id", parsed.data.id);

    if (error) {
      logServerError("academics.toggleAcademicYear", error, {
        userId: auth.user.userId,
        id: parsed.data.id,
      });
      return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
    }

    revalidatePath("/admin/academics");
    return { ok: true };
  } catch (error) {
    logServerError("academics.toggleAcademicYear.unexpected", error);
    return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
  }
}

export async function deleteAcademicYear(id: string): Promise<ActionResult> {
  try {
    const auth = await assertAcademicsAccess();
    if (!auth.ok) return auth;

    const parsedId = recordIdSchema.safeParse(id);
    if (!parsedId.success) {
      return { ok: false, error: PUBLIC_ERROR_MESSAGES.VALIDATION_FAILED };
    }

    const supabase = await createClient();
    const { error } = await supabase
      .from("academic_years")
      .delete()
      .eq("id", parsedId.data);

    if (error) {
      logServerError("academics.deleteAcademicYear", error, {
        userId: auth.user.userId,
        id: parsedId.data,
      });
      return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
    }

    revalidatePath("/admin/academics");
    return { ok: true };
  } catch (error) {
    logServerError("academics.deleteAcademicYear.unexpected", error);
    return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
  }
}

export async function createGrade(input: {
  name: string;
}): Promise<ActionResult> {
  try {
    const auth = await assertAcademicsAccess();
    if (!auth.ok) return auth;

    const parsed = createGradeSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ??
          PUBLIC_ERROR_MESSAGES.VALIDATION_FAILED,
      };
    }

    const supabase = await createClient();
    const { error } = await supabase.from("grades").insert({
      name: parsed.data.name,
    });

    if (error) {
      logServerError("academics.createGrade", error, {
        userId: auth.user.userId,
      });
      return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
    }

    revalidatePath("/admin/academics");
    return { ok: true };
  } catch (error) {
    logServerError("academics.createGrade.unexpected", error);
    return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
  }
}

export async function deleteGrade(id: string): Promise<ActionResult> {
  try {
    const auth = await assertAcademicsAccess();
    if (!auth.ok) return auth;

    const parsedId = recordIdSchema.safeParse(id);
    if (!parsedId.success) {
      return { ok: false, error: PUBLIC_ERROR_MESSAGES.VALIDATION_FAILED };
    }

    const supabase = await createClient();
    const { error } = await supabase
      .from("grades")
      .delete()
      .eq("id", parsedId.data);

    if (error) {
      logServerError("academics.deleteGrade", error, {
        userId: auth.user.userId,
        id: parsedId.data,
      });
      return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
    }

    revalidatePath("/admin/academics");
    return { ok: true };
  } catch (error) {
    logServerError("academics.deleteGrade.unexpected", error);
    return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
  }
}

export async function createClass(input: {
  name: string;
  grade_id: string;
  academic_year_id: string;
}): Promise<ActionResult> {
  try {
    const auth = await assertAcademicsAccess();
    if (!auth.ok) return auth;

    const parsed = createClassSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ??
          PUBLIC_ERROR_MESSAGES.VALIDATION_FAILED,
      };
    }

    const supabase = await createClient();
    const { error } = await supabase.from("classes").insert({
      name: parsed.data.name,
      grade_id: parsed.data.grade_id,
      academic_year_id: parsed.data.academic_year_id,
    });

    if (error) {
      logServerError("academics.createClass", error, {
        userId: auth.user.userId,
      });
      return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
    }

    revalidatePath("/admin/academics");
    return { ok: true };
  } catch (error) {
    logServerError("academics.createClass.unexpected", error);
    return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
  }
}

export async function deleteClass(id: string): Promise<ActionResult> {
  try {
    const auth = await assertAcademicsAccess();
    if (!auth.ok) return auth;

    const parsedId = recordIdSchema.safeParse(id);
    if (!parsedId.success) {
      return { ok: false, error: PUBLIC_ERROR_MESSAGES.VALIDATION_FAILED };
    }

    const supabase = await createClient();
    const { error } = await supabase
      .from("classes")
      .delete()
      .eq("id", parsedId.data);

    if (error) {
      logServerError("academics.deleteClass", error, {
        userId: auth.user.userId,
        id: parsedId.data,
      });
      return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
    }

    revalidatePath("/admin/academics");
    return { ok: true };
  } catch (error) {
    logServerError("academics.deleteClass.unexpected", error);
    return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
  }
}

function revalidateAcademicConsumers() {
  revalidatePath("/admin/academics");
  revalidatePath("/admin/users");
  revalidatePath("/teacher");
  revalidatePath("/teacher/assignments");
  revalidatePath("/teacher/lessons");
  revalidatePath("/teacher/attendance");
  revalidatePath("/teacher/grades");
  revalidatePath("/student");
}

export async function createSubject(input: {
  code: string;
  name: string;
  stage: SubjectStage;
  track: SubjectTrack;
  is_graded: boolean;
  grade_ids?: string[];
}): Promise<ActionResult<{ id: string }>> {
  try {
    const auth = await assertAcademicsAccess();
    if (!auth.ok) return auth;

    const parsed = createSubjectSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ??
          PUBLIC_ERROR_MESSAGES.VALIDATION_FAILED,
      };
    }

    const supabase = await createClient();

    const { data: duplicateCode } = await supabase
      .from("subjects")
      .select("id")
      .ilike("code", parsed.data.code)
      .maybeSingle();

    if (duplicateCode) {
      return { ok: false, error: "كود المادة مستخدم بالفعل، يرجى اختيار كود آخر" };
    }

    const { data: insertedSubject, error } = await supabase
      .from("subjects")
      .insert({
        code: parsed.data.code,
        name: parsed.data.name,
        stage: parsed.data.stage,
        track: parsed.data.track,
        is_graded: parsed.data.is_graded,
        grade_id: null,
      })
      .select("id")
      .single();

    if (error || !insertedSubject) {
      logServerError("academics.createSubject", error, {
        userId: auth.user.userId,
      });
      return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
    }

    if (parsed.data.grade_ids.length > 0) {
      const { error: linkError } = await supabase.from("grade_subjects").insert(
        parsed.data.grade_ids.map((gradeId) => ({
          grade_id: gradeId,
          subject_id: insertedSubject.id,
        }))
      );

      if (linkError && !isMissingGradeSubjectsTableError(linkError)) {
        logServerError("academics.createSubject.linkGrades", linkError, {
          userId: auth.user.userId,
          subjectId: insertedSubject.id,
        });
      }
    }

    revalidateAcademicConsumers();
    return { ok: true, data: { id: insertedSubject.id } };
  } catch (error) {
    logServerError("academics.createSubject.unexpected", error);
    return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
  }
}

export async function updateSubject(input: {
  id: string;
  code: string;
  name: string;
  stage: SubjectStage;
  track: SubjectTrack;
  is_graded: boolean;
}): Promise<ActionResult> {
  try {
    const auth = await assertAcademicsAccess();
    if (!auth.ok) return auth;

    const parsed = updateSubjectSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ??
          PUBLIC_ERROR_MESSAGES.VALIDATION_FAILED,
      };
    }

    const supabase = await createClient();

    const { data: duplicateCode } = await supabase
      .from("subjects")
      .select("id")
      .ilike("code", parsed.data.code)
      .neq("id", parsed.data.id)
      .maybeSingle();

    if (duplicateCode) {
      return { ok: false, error: "كود المادة مستخدم لمادة أخرى بالفعل" };
    }

    const { error } = await supabase
      .from("subjects")
      .update({
        code: parsed.data.code,
        name: parsed.data.name,
        stage: parsed.data.stage,
        track: parsed.data.track,
        is_graded: parsed.data.is_graded,
      })
      .eq("id", parsed.data.id);

    if (error) {
      logServerError("academics.updateSubject", error, {
        userId: auth.user.userId,
        id: parsed.data.id,
      });
      return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
    }

    revalidateAcademicConsumers();
    return { ok: true };
  } catch (error) {
    logServerError("academics.updateSubject.unexpected", error);
    return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
  }
}

export async function deleteSubject(id: string): Promise<ActionResult> {
  try {
    const auth = await assertAcademicsAccess();
    if (!auth.ok) return auth;

    const parsedId = recordIdSchema.safeParse(id);
    if (!parsedId.success) {
      return { ok: false, error: PUBLIC_ERROR_MESSAGES.VALIDATION_FAILED };
    }

    const supabase = await createClient();
    const { error } = await supabase
      .from("subjects")
      .delete()
      .eq("id", parsedId.data);

    if (error) {
      logServerError("academics.deleteSubject", error, {
        userId: auth.user.userId,
        id: parsedId.data,
      });
      return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
    }

    revalidateAcademicConsumers();
    return { ok: true };
  } catch (error) {
    logServerError("academics.deleteSubject.unexpected", error);
    return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
  }
}

export async function saveGradeSubjects(input: {
  grade_id: string;
  subject_ids: string[];
}): Promise<ActionResult<{ added: number; removed: number }>> {
  try {
    const auth = await assertAcademicsAccess();
    if (!auth.ok) return auth;

    const parsed = syncGradeSubjectsSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ??
          PUBLIC_ERROR_MESSAGES.VALIDATION_FAILED,
      };
    }

    const supabase = await createClient();

    const { data: existingRows, error: fetchError } = await supabase
      .from("grade_subjects")
      .select("subject_id")
      .eq("grade_id", parsed.data.grade_id);

    if (fetchError) {
      if (isMissingGradeSubjectsTableError(fetchError)) {
        return {
          ok: false,
          error:
            "جدول grade_subjects غير موجود بعد في Supabase. يرجى تشغيل ملف الهجرة أولاً.",
        };
      }
      logServerError("academics.saveGradeSubjects.fetch", fetchError, {
        userId: auth.user.userId,
        gradeId: parsed.data.grade_id,
      });
      return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
    }

    const currentIds = new Set((existingRows ?? []).map((r) => r.subject_id));
    const nextIds = new Set(parsed.data.subject_ids);

    const toAdd = parsed.data.subject_ids.filter((id) => !currentIds.has(id));
    const toRemove = Array.from(currentIds).filter((id) => !nextIds.has(id));

    if (toRemove.length > 0) {
      const { error: deleteError } = await supabase
        .from("grade_subjects")
        .delete()
        .eq("grade_id", parsed.data.grade_id)
        .in("subject_id", toRemove);

      if (deleteError) {
        logServerError("academics.saveGradeSubjects.delete", deleteError, {
          userId: auth.user.userId,
          gradeId: parsed.data.grade_id,
        });
        return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
      }
    }

    if (toAdd.length > 0) {
      const { error: insertError } = await supabase.from("grade_subjects").insert(
        toAdd.map((subjectId) => ({
          grade_id: parsed.data.grade_id,
          subject_id: subjectId,
        }))
      );

      if (insertError) {
        logServerError("academics.saveGradeSubjects.insert", insertError, {
          userId: auth.user.userId,
          gradeId: parsed.data.grade_id,
        });
        return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
      }
    }

    revalidateAcademicConsumers();
    return { ok: true, data: { added: toAdd.length, removed: toRemove.length } };
  } catch (error) {
    logServerError("academics.saveGradeSubjects.unexpected", error);
    return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
  }
}

export async function assignTeacherToClassSubject(input: {
  class_id: string;
  subject_id: string;
  teacher_id: string;
}): Promise<ActionResult> {
  try {
    const auth = await assertAcademicsAccess();
    if (!auth.ok) return auth;

    const parsed = assignClassSubjectSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ??
          PUBLIC_ERROR_MESSAGES.VALIDATION_FAILED,
      };
    }

    const supabase = await createClient();

    const [classRes, subjectRes, teacherRes, existingRes] = await Promise.all([
      supabase
        .from("classes")
        .select("id, grade_id")
        .eq("id", parsed.data.class_id)
        .single(),
      supabase
        .from("subjects")
        .select("id")
        .eq("id", parsed.data.subject_id)
        .single(),
      supabase
        .from("profiles")
        .select("id, role")
        .eq("id", parsed.data.teacher_id)
        .single(),
      supabase
        .from("class_subjects")
        .select("id")
        .eq("class_id", parsed.data.class_id)
        .eq("subject_id", parsed.data.subject_id)
        .maybeSingle(),
    ]);

    if (classRes.error || !classRes.data || !classRes.data.grade_id) {
      return { ok: false, error: "الفصل المحدد غير موجود" };
    }

    if (subjectRes.error || !subjectRes.data) {
      return { ok: false, error: "المادة المحددة غير موجودة" };
    }

    const gradeLinkCheck = await isSubjectAssignedToGrade(
      supabase,
      classRes.data.grade_id,
      parsed.data.subject_id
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

    if (existingRes.data) {
      return {
        ok: false,
        error: "تم تعيين مدرس لهذه المادة في هذا الفصل مسبقاً",
      };
    }

    const { error } = await supabase.from("class_subjects").insert({
      class_id: parsed.data.class_id,
      subject_id: parsed.data.subject_id,
      teacher_id: parsed.data.teacher_id,
    });

    if (error) {
      logServerError("academics.assignTeacher", error, {
        userId: auth.user.userId,
      });
      return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
    }

    revalidateAcademicConsumers();
    return { ok: true };
  } catch (error) {
    logServerError("academics.assignTeacher.unexpected", error);
    return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
  }
}

export async function deleteClassSubject(id: string): Promise<ActionResult> {
  try {
    const auth = await assertAcademicsAccess();
    if (!auth.ok) return auth;

    const parsedId = recordIdSchema.safeParse(id);
    if (!parsedId.success) {
      return { ok: false, error: PUBLIC_ERROR_MESSAGES.VALIDATION_FAILED };
    }

    const supabase = await createClient();
    const { error } = await supabase
      .from("class_subjects")
      .delete()
      .eq("id", parsedId.data);

    if (error) {
      logServerError("academics.deleteClassSubject", error, {
        userId: auth.user.userId,
        id: parsedId.data,
      });
      return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
    }

    revalidateAcademicConsumers();
    return { ok: true };
  } catch (error) {
    logServerError("academics.deleteClassSubject.unexpected", error);
    return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
  }
}
