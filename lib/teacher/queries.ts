import "server-only";
import { createClient } from "@/lib/supabase/server";
import {
  UnauthorizedError,
  requirePermission,
  type AuthenticatedProfile,
} from "@/lib/security/admin-guard";
import { PUBLIC_ERROR_MESSAGES, logServerError } from "@/lib/security/logger";
import type { PermissionKey } from "@/lib/security/permissions";
import { rateLimit } from "@/lib/security/rate-limit";
import type { UserRole } from "@/types/database";

export interface TeacherClassSubjectOption {
  id: string;
  classId: string;
  className: string;
  gradeName: string;
  subjectName: string;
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
    .select("id, teacher_id")
    .eq("id", classSubjectId);

  if (user.role !== "admin") {
    query = query.eq("teacher_id", user.userId);
  }

  const { data, error } = await query.maybeSingle();

  if (error || !data) {
    return {
      ok: false,
      error: "غير مصرح لك بالوصول إلى هذا الفصل أو المادة",
    };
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
      "id, class_id, teacher_id, classes(id, name, grades(id, name)), subjects(id, name)"
    );

  if (role !== "admin") {
    query = query.eq("teacher_id", userId);
  }

  const { data, error } = await query;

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

    const gradeName = gradeObj?.name ?? "";
    const classTitle = gradeName ? `${gradeName} - ${classObj.name}` : classObj.name;

    mapped.push({
      id: row.id,
      classId: row.class_id,
      className: classObj.name,
      gradeName,
      subjectName: subjectObj.name,
      label: `${subjectObj.name} — ${classTitle}`,
    });
  }

  return mapped;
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
