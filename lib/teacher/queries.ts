import "server-only";
import { createClient } from "@/lib/supabase/server";
import {
  fetchGradeSubjectPairs,
  isSubjectAssignedToGrade,
} from "@/lib/academics/grade-subjects";
import {
  UnauthorizedError,
  requirePermission,
  type AuthenticatedProfile,
} from "@/lib/security/admin-guard";
import { PUBLIC_ERROR_MESSAGES, logServerError } from "@/lib/security/logger";
import type { PermissionKey } from "@/lib/security/permissions";
import { rateLimit } from "@/lib/security/rate-limit";
import { isAdminRole } from "@/lib/auth/roles";
import { compareClassesNaturally } from "@/lib/utils/academics";
import type { UserRole } from "@/types/database";

export interface TeacherClassSubjectOption {
  id: string;
  classId: string;
  className: string;
  gradeName: string;
  subjectName: string;
  subjectCode: string;
  isGraded: boolean;
  label: string;
}

export interface StudentOption {
  id: string;
  fullName: string;
  classId: string | null;
}

function unwrapRel<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

export async function assertTeacherModuleAction(
  permission: PermissionKey,
  rateKey: string
): Promise<
  { ok: true; user: AuthenticatedProfile } | { ok: false; error: string }
> {
  try {
    const user = await requirePermission(permission);

    const rateResult = await rateLimit({
      key: rateKey,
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

export async function assertTeacherOwnsClassSubject(
  user: AuthenticatedProfile,
  classSubjectId: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  const supabase = await createClient();
  let query = supabase
    .from("class_subjects")
    .select("id, teacher_id, subject_id, classes(grade_id)")
    .eq("id", classSubjectId);

  if (!isAdminRole(user.role)) {
    query = query.eq("teacher_id", user.userId);
  }

  const { data, error } = await query.maybeSingle();

  if (error || !data) {
    return {
      ok: false,
      error: "غير مصرح لك بالوصول إلى هذا الفصل أو المادة",
    };
  }

  const classRel = unwrapRel(data.classes);
  if (classRel?.grade_id && data.subject_id) {
    const gradeLinkCheck = await isSubjectAssignedToGrade(
      supabase,
      classRel.grade_id,
      data.subject_id
    );
    if (!gradeLinkCheck.ok) {
      return { ok: false, error: gradeLinkCheck.error };
    }
  }

  return { ok: true };
}

export async function fetchTeacherClassSubjects(
  userId: string,
  role: UserRole = "teacher"
): Promise<TeacherClassSubjectOption[]> {
  const supabase = await createClient();
  let query = supabase
    .from("class_subjects")
    .select(
      "id, class_id, subject_id, teacher_id, classes(id, name, grade_id, grades(id, name)), subjects(id, code, name, is_graded)"
    );

  if (!isAdminRole(role)) {
    query = query.eq("teacher_id", userId);
  }

  const [{ data, error }, gradeSubjects] = await Promise.all([
    query,
    fetchGradeSubjectPairs(supabase),
  ]);

  if (error) {
    logServerError("teacherQueries.classSubjects", error, { userId });
    return [];
  }

  const mapped: TeacherClassSubjectOption[] = [];

  for (const row of data ?? []) {
    const classObj = unwrapRel(row.classes);
    const gradeObj = unwrapRel(classObj?.grades);
    const subjectObj = unwrapRel(row.subjects);

    if (!row.class_id || !classObj || !subjectObj) {
      continue;
    }

    if (
      gradeSubjects.available &&
      classObj.grade_id &&
      !gradeSubjects.pairs.has(`${classObj.grade_id}:${subjectObj.id}`)
    ) {
      continue;
    }

    const gradeName = gradeObj?.name ?? "";
    const classTitle = gradeName
      ? `${gradeName} — ${classObj.name}`
      : classObj.name;
    const subjectCode = subjectObj.code ?? "";
    const subjectDisplay = subjectCode
      ? `[${subjectCode}] ${subjectObj.name}`
      : subjectObj.name;

    mapped.push({
      id: row.id,
      classId: row.class_id,
      className: classObj.name,
      gradeName,
      subjectName: subjectObj.name,
      subjectCode,
      isGraded: subjectObj.is_graded ?? true,
      label: `${classTitle} | ${subjectDisplay}`,
    });
  }

  return mapped.sort((a, b) => {
    const clsCmp = compareClassesNaturally(
      { gradeName: a.gradeName, className: a.className },
      { gradeName: b.gradeName, className: b.className }
    );
    return clsCmp !== 0
      ? clsCmp
      : a.subjectName.localeCompare(b.subjectName, "en");
  });
}

export async function fetchStudentsList(
  classIds?: string[]
): Promise<StudentOption[]> {
  const supabase = await createClient();
  let query = supabase
    .from("profiles")
    .select("id, full_name, class_id")
    .eq("role", "student")
    .order("full_name", { ascending: true });

  if (classIds && classIds.length > 0) {
    query = query.in("class_id", classIds);
  } else if (classIds && classIds.length === 0) {
    return [];
  }

  const { data, error } = await query;

  if (error) {
    logServerError("teacherQueries.students", error);
    return [];
  }

  return (data ?? []).map((row) => ({
    id: row.id,
    fullName: row.full_name,
    classId: row.class_id,
  }));
}
