"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { uploadModuleFile } from "@/lib/supabase/storage";
import { PUBLIC_ERROR_MESSAGES, logServerError } from "@/lib/security/logger";
import { createLessonSchema, recordIdSchema } from "@/lib/security/validation";
import {
  assertTeacherModuleAction,
  assertTeacherOwnsClassSubject,
} from "@/lib/teacher/queries";

export async function createLessonAction(
  formData: FormData
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const auth = await assertTeacherModuleAction(
      "manage_lessons",
      "teacher_lessons"
    );
    if (!auth.ok) {
      return auth;
    }

    const parsed = createLessonSchema.safeParse({
      class_subject_id: String(formData.get("class_subject_id") ?? ""),
      title: String(formData.get("title") ?? ""),
      description: formData.get("description")
        ? String(formData.get("description"))
        : null,
      video_url: formData.get("video_url")
        ? String(formData.get("video_url"))
        : null,
      file_url: formData.get("file_url")
        ? String(formData.get("file_url"))
        : null,
    });

    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ??
          PUBLIC_ERROR_MESSAGES.VALIDATION_FAILED,
      };
    }

    const ownership = await assertTeacherOwnsClassSubject(
      auth.user,
      parsed.data.class_subject_id
    );
    if (!ownership.ok) {
      return ownership;
    }

    let resolvedFileUrl = parsed.data.file_url;
    const uploadedFile = formData.get("file");

    if (uploadedFile instanceof File && uploadedFile.size > 0) {
      const uploadResult = await uploadModuleFile({
        bucket: "lessons-files",
        folder: parsed.data.class_subject_id,
        file: uploadedFile,
      });

      if (!uploadResult.ok) {
        return { ok: false, error: uploadResult.error };
      }

      resolvedFileUrl = uploadResult.publicUrl;
    }

    const supabase = await createClient();
    const { error } = await supabase.from("lessons").insert({
      class_subject_id: parsed.data.class_subject_id,
      title: parsed.data.title,
      description: parsed.data.description,
      video_url: parsed.data.video_url,
      file_url: resolvedFileUrl,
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

    const parsedId = recordIdSchema.safeParse(lessonId);
    if (!parsedId.success) {
      return { ok: false, error: PUBLIC_ERROR_MESSAGES.VALIDATION_FAILED };
    }

    const supabase = await createClient();
    const { data: existing, error: lookupError } = await supabase
      .from("lessons")
      .select("id, class_subject_id")
      .eq("id", parsedId.data)
      .single();

    if (lookupError || !existing?.class_subject_id) {
      return { ok: false, error: "الحصة غير موجودة" };
    }

    const ownership = await assertTeacherOwnsClassSubject(
      auth.user,
      existing.class_subject_id
    );
    if (!ownership.ok) {
      return ownership;
    }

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
