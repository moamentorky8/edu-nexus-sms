"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { PUBLIC_ERROR_MESSAGES, logServerError } from "@/lib/security/logger";
import { createLessonSchema, userIdSchema } from "@/lib/security/validation";
import { assertTeacherModuleAction } from "@/lib/teacher/queries";

export async function createLessonAction(input: {
  class_subject_id: string;
  title: string;
  description?: string | null;
  video_url?: string | null;
  file_url?: string | null;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const auth = await assertTeacherModuleAction(
      "manage_lessons",
      "teacher_lessons"
    );
    if (!auth.ok) {
      return auth;
    }

    const parsed = createLessonSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ??
          PUBLIC_ERROR_MESSAGES.VALIDATION_FAILED,
      };
    }

    const supabase = await createClient();
    const { error } = await supabase.from("lessons").insert({
      class_subject_id: parsed.data.class_subject_id,
      title: parsed.data.title,
      description: parsed.data.description,
      video_url: parsed.data.video_url,
      file_url: parsed.data.file_url,
    });

    if (error) {
      logServerError("teacherLessons.create", error, {
        userId: auth.user.userId,
      });
      return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
    }

    revalidatePath("/teacher/lessons");
    return { ok: true };
  } catch (error) {
    logServerError("teacherLessons.createLessonAction", error);
    return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
  }
}

export async function deleteLessonAction(
  lessonId: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const auth = await assertTeacherModuleAction(
      "manage_lessons",
      "teacher_lessons"
    );
    if (!auth.ok) {
      return auth;
    }

    const parsedId = userIdSchema.safeParse(lessonId);
    if (!parsedId.success) {
      return { ok: false, error: PUBLIC_ERROR_MESSAGES.VALIDATION_FAILED };
    }

    const supabase = await createClient();
    const { error } = await supabase
      .from("lessons")
      .delete()
      .eq("id", parsedId.data);

    if (error) {
      logServerError("teacherLessons.delete", error, {
        userId: auth.user.userId,
        lessonId: parsedId.data,
      });
      return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
    }

    revalidatePath("/teacher/lessons");
    return { ok: true };
  } catch (error) {
    logServerError("teacherLessons.deleteLessonAction", error);
    return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
  }
}
