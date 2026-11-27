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

  const classSubjects = await fetchTeacherClassSubjects(
    user.userId,
    user.role
  );
  const classSubjectIds = classSubjects.map((cs) => cs.id);
  const classIds = Array.from(new Set(classSubjects.map((cs) => cs.classId)));

  const [students, gradesResult] = await Promise.all([
    fetchStudentsList(classIds),
    classSubjectIds.length > 0
      ? supabase
          .from("student_grades")
          .select(
            "id, student_id, class_subject_id, coursework, midterm, final_exam"
          )
          .in("class_subject_id", classSubjectIds)
      : Promise.resolve({ data: [], error: null }),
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
