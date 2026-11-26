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

export interface TeacherClassSubjectOption {
  id: string;
  classId: string;
  className: string;
  subjectName: string;
  label: string;
  isAssignedToMe: boolean;
}

export interface StudentOption {
  id: string;
  fullName: string;
  classId: string | null;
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

export async function fetchTeacherClassSubjects(
  userId: string
): Promise<TeacherClassSubjectOption[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("class_subjects")
    .select("id, class_id, teacher_id, classes(id, name), subjects(id, name)");

  if (error) {
    logServerError("teacherQueries.classSubjects", error, { userId });
    return [];
  }

  const mapped: TeacherClassSubjectOption[] = [];

  for (const row of data ?? []) {
    const classObj = Array.isArray(row.classes) ? row.classes[0] : row.classes;
    const subjectObj = Array.isArray(row.subjects)
      ? row.subjects[0]
      : row.subjects;

    if (!row.class_id || !classObj || !subjectObj) {
      continue;
    }

    mapped.push({
      id: row.id,
      classId: row.class_id,
      className: classObj.name,
      subjectName: subjectObj.name,
      label: `${subjectObj.name} — ${classObj.name}`,
      isAssignedToMe: row.teacher_id === userId,
    });
  }

  return mapped.sort(
    (a, b) => Number(b.isAssignedToMe) - Number(a.isAssignedToMe)
  );
}

export async function fetchStudentsList(): Promise<StudentOption[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, class_id")
    .eq("role", "student")
    .order("full_name", { ascending: true });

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
