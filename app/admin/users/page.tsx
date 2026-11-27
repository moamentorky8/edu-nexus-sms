import { createAdminClient } from "@/lib/supabase/admin";
import { requirePermissionOrRedirect } from "@/lib/security/admin-guard";
import { logServerError } from "@/lib/security/logger";
import { adminUserRowSchema, validateOutput } from "@/lib/security/validation";
import { UsersManagementClient } from "@/components/admin/UsersManagementClient";
import type {
  AdminUserRow,
  ClassSelectOption,
  StudentSelectOption,
  SubjectSelectOption,
} from "@/app/admin/users/actions";

export const dynamic = "force-dynamic";

function unwrapRel<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

async function listAllAuthUserEmails(): Promise<Map<string, string>> {
  const supabaseAdmin = createAdminClient();
  const emailById = new Map<string, string>();
  const perPage = 1000;
  let page = 1;

  while (true) {
    const { data, error } = await supabaseAdmin.auth.admin.listUsers({
      page,
      perPage,
    });

    if (error) {
      logServerError("adminUsersPage.authUsersList", error, { page });
      break;
    }

    const batch = data?.users ?? [];
    for (const authUser of batch) {
      if (authUser.email) {
        emailById.set(authUser.id, authUser.email);
      }
    }

    if (batch.length < perPage) {
      break;
    }
    page += 1;
  }

  return emailById;
}

export default async function AdminUsersPage() {
  const currentUser = await requirePermissionOrRedirect("manage_users");
  const supabaseAdmin = createAdminClient();

  const [
    profilesRes,
    emailById,
    classesRes,
    subjectsRes,
    parentStudentRes,
    classSubjectsRes,
  ] = await Promise.all([
    supabaseAdmin
      .from("profiles")
      .select("id, full_name, role, phone, class_id, permissions, created_at")
      .order("created_at", { ascending: false }),
    listAllAuthUserEmails(),
    supabaseAdmin
      .from("classes")
      .select(
        "id, name, grade_id, grades(id, name), academic_years(id, name)"
      )
      .order("name", { ascending: true }),
    supabaseAdmin
      .from("subjects")
      .select("id, name, grade_id")
      .order("name", { ascending: true }),
    supabaseAdmin.from("parent_student").select("parent_id, student_id"),
    supabaseAdmin
      .from("class_subjects")
      .select(
        "id, class_id, subject_id, teacher_id, classes(id, name, grades(id, name)), subjects(id, name)"
      ),
  ]);

  if (profilesRes.error) {
    logServerError("adminUsersPage.profilesList", profilesRes.error);
  }
  if (classesRes.error) {
    logServerError("adminUsersPage.classesList", classesRes.error);
  }

  const classOptions: ClassSelectOption[] = (classesRes.data ?? []).map(
    (cls) => {
      const gradeRel = unwrapRel(cls.grades);
      const yearRel = unwrapRel(cls.academic_years);
      const gradeName = gradeRel?.name ?? "بدون صف";
      const yearName = yearRel?.name ?? "";
      return {
        id: cls.id,
        name: cls.name,
        grade_id: cls.grade_id,
        grade_name: gradeName,
        academic_year_name: yearName,
        label: yearName
          ? `${gradeName} - ${cls.name} (${yearName})`
          : `${gradeName} - ${cls.name}`,
      };
    }
  );

  const classLabelById = new Map<string, string>();
  for (const cls of classOptions) {
    classLabelById.set(cls.id, `${cls.grade_name} - ${cls.name}`);
  }

  const subjectOptions: SubjectSelectOption[] = (subjectsRes.data ?? []).map(
    (sub) => ({
      id: sub.id,
      name: sub.name,
      grade_id: sub.grade_id,
    })
  );

  const profileNameById = new Map<string, string>();
  for (const profile of profilesRes.data ?? []) {
    profileNameById.set(profile.id, profile.full_name);
  }

  const studentOptions: StudentSelectOption[] = (profilesRes.data ?? [])
    .filter((profile) => profile.role === "student")
    .map((profile) => ({
      id: profile.id,
      full_name: profile.full_name,
      class_label: profile.class_id
        ? (classLabelById.get(profile.class_id) ?? null)
        : null,
    }));

  const childrenByParentId = new Map<string, string[]>();
  for (const link of parentStudentRes.data ?? []) {
    const list = childrenByParentId.get(link.parent_id) ?? [];
    list.push(link.student_id);
    childrenByParentId.set(link.parent_id, list);
  }

  const assignmentsByTeacherId = new Map<
    string,
    Array<{
      id: string;
      class_id: string;
      subject_id: string;
      label: string;
    }>
  >();

  for (const cs of classSubjectsRes.data ?? []) {
    if (!cs.teacher_id || !cs.class_id || !cs.subject_id) {
      continue;
    }
    const classRel = unwrapRel(cs.classes);
    const gradeRel = unwrapRel(classRel?.grades);
    const subjectRel = unwrapRel(cs.subjects);
    const classTitle = gradeRel?.name
      ? `${gradeRel.name} - ${classRel?.name ?? ""}`
      : (classRel?.name ?? "—");
    const label = `${subjectRel?.name ?? "مادة"} (${classTitle})`;

    const list = assignmentsByTeacherId.get(cs.teacher_id) ?? [];
    list.push({
      id: cs.id,
      class_id: cs.class_id,
      subject_id: cs.subject_id,
      label,
    });
    assignmentsByTeacherId.set(cs.teacher_id, list);
  }

  const safeUsers: AdminUserRow[] = (profilesRes.data ?? []).map((profile) => {
    const linkedIds = childrenByParentId.get(profile.id) ?? [];
    const linkedNames = linkedIds
      .map((id) => profileNameById.get(id))
      .filter((name): name is string => Boolean(name));

    return validateOutput(adminUserRowSchema, {
      ...profile,
      email: emailById.get(profile.id) ?? null,
      class_label: profile.class_id
        ? (classLabelById.get(profile.class_id) ?? null)
        : null,
      linked_student_ids: linkedIds,
      linked_student_names: linkedNames,
      teacher_assignments: assignmentsByTeacherId.get(profile.id) ?? [],
    });
  });

  return (
    <UsersManagementClient
      initialUsers={safeUsers}
      currentAdminId={currentUser.userId}
      classOptions={classOptions}
      subjectOptions={subjectOptions}
      studentOptions={studentOptions}
    />
  );
}
