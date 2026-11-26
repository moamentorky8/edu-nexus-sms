import { createClient } from "@/lib/supabase/server";
import { requirePermissionOrRedirect } from "@/lib/security/admin-guard";
import { logServerError } from "@/lib/security/logger";
import {
  fetchStudentsList,
  fetchTeacherClassSubjects,
} from "@/lib/teacher/queries";
import {
  AttendanceClient,
  type AttendanceRecordRow,
} from "@/components/teacher/AttendanceClient";

export const dynamic = "force-dynamic";

export default async function TeacherAttendancePage() {
  const user = await requirePermissionOrRedirect("manage_attendance");
  const supabase = await createClient();

  const [classSubjects, students, attendanceResult] = await Promise.all([
    fetchTeacherClassSubjects(user.userId),
    fetchStudentsList(),
    supabase
      .from("attendance")
      .select(
        "id, student_id, class_subject_id, date, session_number, status, note"
      )
      .order("date", { ascending: false })
      .limit(20),
  ]);

  if (attendanceResult.error) {
    logServerError("teacherAttendancePage.fetch", attendanceResult.error);
  }

  const recentAttendance: AttendanceRecordRow[] = (
    attendanceResult.data ?? []
  ).map((row) => ({
    id: row.id,
    student_id: row.student_id,
    class_subject_id: row.class_subject_id,
    date: row.date,
    session_number: row.session_number,
    status: row.status,
    note: row.note,
  }));

  const todayDate = new Date().toISOString().slice(0, 10);

  return (
    <AttendanceClient
      classSubjects={classSubjects}
      students={students}
      recentAttendance={recentAttendance}
      todayDate={todayDate}
    />
  );
}
