"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { PUBLIC_ERROR_MESSAGES, logServerError } from "@/lib/security/logger";
import {
  createAssignmentSchema,
  userIdSchema,
} from "@/lib/security/validation";
import { assertTeacherModuleAction } from "@/lib/teacher/queries";

export async function createAssignmentAction(input: {
  class_subject_id: string;
  title: string;
  description?: string | null;
  deadline: string;
  max_score: number;
  file_url?: string | null;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const auth = await assertTeacherModuleAction(
      "manage_assignments",
      "teacher_assignments"
    );
    if (!auth.ok) {
      return auth;
    }

    const parsed = createAssignmentSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ??
          PUBLIC_ERROR_MESSAGES.VALIDATION_FAILED,
      };
    }

    const deadlineDate = new Date(parsed.data.deadline);
    if (Number.isNaN(deadlineDate.getTime())) {
      return { ok: false, error: "تاريخ التسليم غير صالح" };
    }

    const supabase = await createClient();
    const { error } = await supabase.from("assignments").insert({
      class_subject_id: parsed.data.class_subject_id,
      title: parsed.data.title,
      description: parsed.data.description,
      deadline: deadlineDate.toISOString(),
      max_score: parsed.data.max_score,
      file_url: parsed.data.file_url,
    });

    if (error) {
      logServerError("teacherAssignments.create", error, {
        userId: auth.user.userId,
      });
      return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
    }

    revalidatePath("/teacher/assignments");
    return { ok: true };
  } catch (error) {
    logServerError("teacherAssignments.createAssignmentAction", error);
    return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
  }
}

export async function deleteAssignmentAction(
  assignmentId: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const auth = await assertTeacherModuleAction(
      "manage_assignments",
      "teacher_assignments"
    );
    if (!auth.ok) {
      return auth;
    }

    const parsedId = userIdSchema.safeParse(assignmentId);
    if (!parsedId.success) {
      return { ok: false, error: PUBLIC_ERROR_MESSAGES.VALIDATION_FAILED };
    }

    const supabase = await createClient();
    const { error } = await supabase
      .from("assignments")
      .delete()
      .eq("id", parsedId.data);

    if (error) {
      logServerError("teacherAssignments.delete", error, {
        userId: auth.user.userId,
        assignmentId: parsedId.data,
      });
      return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
    }

    revalidatePath("/teacher/assignments");
    return { ok: true };
  } catch (error) {
    logServerError("teacherAssignments.deleteAssignmentAction", error);
    return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
  }
}
