import { createClient } from "@/lib/supabase/server";
import { requirePermissionOrRedirect } from "@/lib/security/admin-guard";
import { logServerError } from "@/lib/security/logger";
import { fetchTeacherClassSubjects } from "@/lib/teacher/queries";
import {
  AssignmentsClient,
  type AssignmentRow,
} from "@/components/teacher/AssignmentsClient";

export const dynamic = "force-dynamic";

export default async function TeacherAssignmentsPage() {
  const user = await requirePermissionOrRedirect("manage_assignments");
  const supabase = await createClient();

  const [classSubjects, assignmentsResult] = await Promise.all([
    fetchTeacherClassSubjects(user.userId),
    supabase
      .from("assignments")
      .select(
        "id, class_subject_id, title, description, file_url, deadline, max_score, created_at"
      )
      .order("deadline", { ascending: true })
      .limit(50),
  ]);

  if (assignmentsResult.error) {
    logServerError("teacherAssignmentsPage.fetch", assignmentsResult.error);
  }

  const assignments: AssignmentRow[] = (assignmentsResult.data ?? []).map(
    (row) => ({
      id: row.id,
      class_subject_id: row.class_subject_id,
      title: row.title,
      description: row.description,
      file_url: row.file_url,
      deadline: row.deadline,
      max_score: row.max_score,
      created_at: row.created_at,
    })
  );

  const nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const defaultDeadline = nextWeek.toISOString().slice(0, 16);

  return (
    <AssignmentsClient
      classSubjects={classSubjects}
      assignments={assignments}
      defaultDeadline={defaultDeadline}
    />
  );
}
