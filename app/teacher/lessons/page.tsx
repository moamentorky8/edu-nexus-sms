import { createClient } from "@/lib/supabase/server";
import { requirePermissionOrRedirect } from "@/lib/security/admin-guard";
import { logServerError } from "@/lib/security/logger";
import { fetchTeacherClassSubjects } from "@/lib/teacher/queries";
import { LessonsClient, type LessonRow } from "@/components/teacher/LessonsClient";

export const dynamic = "force-dynamic";

export default async function TeacherLessonsPage() {
  const user = await requirePermissionOrRedirect("manage_lessons");
  const supabase = await createClient();

  const classSubjects = await fetchTeacherClassSubjects(
    user.userId,
    user.role
  );
  const classSubjectIds = classSubjects.map((cs) => cs.id);

  const lessonsResult =
    classSubjectIds.length > 0
      ? await supabase
          .from("lessons")
          .select(
            "id, class_subject_id, title, description, video_url, file_url, created_at"
          )
          .in("class_subject_id", classSubjectIds)
          .order("created_at", { ascending: false })
      : { data: [], error: null };

  if (lessonsResult.error) {
    logServerError("teacherLessonsPage.fetch", lessonsResult.error);
  }

  const lessons: LessonRow[] = (lessonsResult.data ?? []).map((row) => ({
    id: row.id,
    class_subject_id: row.class_subject_id,
    title: row.title,
    description: row.description,
    video_url: row.video_url,
    file_url: row.file_url,
    created_at: row.created_at,
  }));

  return <LessonsClient classSubjects={classSubjects} lessons={lessons} />;
}
