import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { logServerError } from "@/lib/security/logger";
import type { Database } from "@/types/database";

type AppSupabaseClient = SupabaseClient<Database>;

export function isMissingGradeSubjectsTableError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const err = error as { code?: string; message?: string };
  if (err.code === "PGRST205" || err.code === "42P01") return true;
  return (
    typeof err.message === "string" && err.message.includes("grade_subjects")
  );
}

export async function fetchGradeSubjectPairs(
  supabase: AppSupabaseClient
): Promise<{
  available: boolean;
  pairs: Set<string>;
  rows: Array<{ id: string; grade_id: string; subject_id: string }>;
}> {
  const { data, error } = await supabase
    .from("grade_subjects")
    .select("id, grade_id, subject_id");

  if (error) {
    if (isMissingGradeSubjectsTableError(error)) {
      return { available: false, pairs: new Set(), rows: [] };
    }
    logServerError("gradeSubjects.fetchPairs", error);
    return { available: true, pairs: new Set(), rows: [] };
  }

  const pairs = new Set<string>();
  const rows: Array<{ id: string; grade_id: string; subject_id: string }> = [];

  for (const row of data ?? []) {
    pairs.add(`${row.grade_id}:${row.subject_id}`);
    rows.push({
      id: row.id,
      grade_id: row.grade_id,
      subject_id: row.subject_id,
    });
  }

  return { available: true, pairs, rows };
}

export async function isSubjectAssignedToGrade(
  supabase: AppSupabaseClient,
  gradeId: string,
  subjectId: string
): Promise<{ ok: true; tableAvailable: boolean } | { ok: false; error: string }> {
  const { data, error } = await supabase
    .from("grade_subjects")
    .select("id")
    .eq("grade_id", gradeId)
    .eq("subject_id", subjectId)
    .maybeSingle();

  if (error) {
    if (isMissingGradeSubjectsTableError(error)) {
      return {
        ok: false,
        error:
          "جدول grade_subjects غير منشأ بعد في قاعدة البيانات، يرجى تشغيل ملف الهجرة أولاً",
      };
    }
    logServerError("gradeSubjects.checkLink", error, { gradeId, subjectId });
    return {
      ok: false,
      error: "تعذر التحقق من ارتباط المادة بالصف الدراسي",
    };
  }

  if (!data) {
    return {
      ok: false,
      error: "هذه المادة غير مرتبطة بالصف الدراسي الخاص بهذا الفصل في جدول مواد الصفوف",
    };
  }

  return { ok: true, tableAvailable: true };
}
