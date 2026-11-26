import { createClient } from "@/lib/supabase/server";
import { requirePermissionOrRedirect } from "@/lib/security/admin-guard";
import { logServerError } from "@/lib/security/logger";
import { fetchStudentsList } from "@/lib/teacher/queries";
import {
  WarningsClient,
  type WarningRow,
} from "@/components/teacher/WarningsClient";

export const dynamic = "force-dynamic";

export default async function TeacherWarningsPage() {
  const user = await requirePermissionOrRedirect("send_warnings");
  const supabase = await createClient();

  const [students, warningsResult] = await Promise.all([
    fetchStudentsList(),
    supabase
      .from("warnings")
      .select("id, student_id, title, message, severity, is_read, created_at")
      .order("created_at", { ascending: false })
      .limit(50),
  ]);

  if (warningsResult.error) {
    logServerError("teacherWarningsPage.fetch", warningsResult.error);
  }

  const warnings: WarningRow[] = (warningsResult.data ?? []).map((row) => ({
    id: row.id,
    student_id: row.student_id,
    title: row.title,
    message: row.message,
    severity: row.severity,
    is_read: row.is_read,
    created_at: row.created_at,
  }));

  return <WarningsClient students={students} warnings={warnings} />;
}
