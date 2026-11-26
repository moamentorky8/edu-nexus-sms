import { createClient } from "@/lib/supabase/server";
import { requirePermissionOrRedirect } from "@/lib/security/admin-guard";
import { logServerError } from "@/lib/security/logger";
import {
  fetchStudentsList,
  fetchTeacherClassSubjects,
} from "@/lib/teacher/queries";
import {
  GradesClient,
  type StudentGradeRow,
} from "@/components/teacher/GradesClient";

export const dynamic = "force-dynamic";

export default async function TeacherGradesPage() {
  const user = await requirePermissionOrRedirect("manage_grades");
  const supabase = await createClient();

  const [classSubjects, students, gradesResult] = await Promise.all([
    fetchTeacherClassSubjects(user.userId),
    fetchStudentsList(),
    supabase
      .from("student_grades")
      .select("id, student_id, class_subject_id, coursework, midterm, final_exam"),
  ]);

  if (gradesResult.error) {
    logServerError("teacherGradesPage.fetch", gradesResult.error);
  }

  const existingGrades: StudentGradeRow[] = (gradesResult.data ?? []).map(
    (row) => ({
      id: row.id,
      student_id: row.student_id,
      class_subject_id: row.class_subject_id,
      coursework: row.coursework,
      midterm: row.midterm,
      final_exam: row.final_exam,
    })
  );

  return (
    <GradesClient
      classSubjects={classSubjects}
      students={students}
      existingGrades={existingGrades}
    />
  );
}
