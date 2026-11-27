import { createClient } from "@/lib/supabase/server";
import { requirePermissionOrRedirect } from "@/lib/security/admin-guard";
import { logServerError } from "@/lib/security/logger";
import {
  fetchStudentsList,
  fetchTeacherClassSubjects,
} from "@/lib/teacher/queries";
import {
  AssignmentsClient,
  type AssignmentRow,
  type SubmissionRow,
} from "@/components/teacher/AssignmentsClient";

export const dynamic = "force-dynamic";

export default async function TeacherAssignmentsPage() {
  const user = await requirePermissionOrRedirect("manage_assignments");
  const supabase = await createClient();

  const classSubjects = await fetchTeacherClassSubjects(
    user.userId,
    user.role
  );
  const classSubjectIds = classSubjects.map((cs) => cs.id);
  const classIds = Array.from(new Set(classSubjects.map((cs) => cs.classId)));

  const [assignmentsResult, students] = await Promise.all([
    classSubjectIds.length > 0
      ? supabase
          .from("assignments")
          .select(
            "id, class_subject_id, title, description, file_url, deadline, max_score, created_at"
          )
          .in("class_subject_id", classSubjectIds)
          .order("deadline", { ascending: true })
      : Promise.resolve({ data: [], error: null }),
    fetchStudentsList(classIds),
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

  const assignmentIds = assignments.map((a) => a.id);
  let submissions: SubmissionRow[] = [];

  if (assignmentIds.length > 0) {
    const { data: subsData, error: subsError } = await supabase
      .from("submissions")
      .select(
        "id, assignment_id, student_id, file_url, score, feedback, submitted_at, profiles(id, full_name, class_id)"
      )
      .in("assignment_id", assignmentIds)
      .order("submitted_at", { ascending: false });

    if (subsError) {
      logServerError("teacherAssignmentsPage.submissions", subsError);
    }

    submissions = (subsData ?? []).map((row) => {
      const profileRel = Array.isArray(row.profiles)
        ? row.profiles[0]
        : row.profiles;
      return {
        id: row.id,
        assignment_id: row.assignment_id,
        student_id: row.student_id,
        student_name: profileRel?.full_name ?? "طالب",
        student_class_id: profileRel?.class_id ?? null,
        file_url: row.file_url,
        score: row.score,
        feedback: row.feedback,
        submitted_at: row.submitted_at,
      };
    });
  }

  const nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const defaultDeadline = nextWeek.toISOString().slice(0, 16);

  return (
    <AssignmentsClient
      classSubjects={classSubjects}
      assignments={assignments}
      submissions={submissions}
      students={students}
      defaultDeadline={defaultDeadline}
    />
  );
}
