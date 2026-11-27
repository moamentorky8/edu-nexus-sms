"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { uploadModuleFile } from "@/lib/supabase/storage";
import { PUBLIC_ERROR_MESSAGES, logServerError } from "@/lib/security/logger";
import {
  createAssignmentSchema,
  gradeSubmissionSchema,
  recordIdSchema,
} from "@/lib/security/validation";
import {
  assertTeacherModuleAction,
  assertTeacherOwnsClassSubject,
} from "@/lib/teacher/queries";

export async function createAssignmentAction(
  formData: FormData
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const auth = await assertTeacherModuleAction(
      "manage_assignments",
      "teacher_assignments"
    );
    if (!auth.ok) {
      return auth;
    }

    const parsed = createAssignmentSchema.safeParse({
      class_subject_id: String(formData.get("class_subject_id") ?? ""),
      title: String(formData.get("title") ?? ""),
      description: formData.get("description")
        ? String(formData.get("description"))
        : null,
      deadline: String(formData.get("deadline") ?? ""),
      max_score: formData.get("max_score") ?? 10,
      file_url: formData.get("file_url") ? String(formData.get("file_url")) : null,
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

    const deadlineDate = new Date(parsed.data.deadline);
    if (Number.isNaN(deadlineDate.getTime())) {
      return { ok: false, error: "تاريخ التسليم غير صالح" };
    }

    let resolvedFileUrl = parsed.data.file_url;
    const uploadedFile = formData.get("file");

    if (uploadedFile instanceof File && uploadedFile.size > 0) {
      const uploadResult = await uploadModuleFile({
        bucket: "assignments-submissions",
        folder: parsed.data.class_subject_id,
        file: uploadedFile,
      });

      if (!uploadResult.ok) {
        return { ok: false, error: uploadResult.error };
      }

      resolvedFileUrl = uploadResult.publicUrl;
    }

    const supabase = await createClient();
    const { error } = await supabase.from("assignments").insert({
      class_subject_id: parsed.data.class_subject_id,
      title: parsed.data.title,
      description: parsed.data.description,
      deadline: deadlineDate.toISOString(),
      max_score: parsed.data.max_score,
      file_url: resolvedFileUrl,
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

    const parsedId = recordIdSchema.safeParse(assignmentId);
    if (!parsedId.success) {
      return { ok: false, error: PUBLIC_ERROR_MESSAGES.VALIDATION_FAILED };
    }

    const supabase = await createClient();
    const { data: existing, error: lookupError } = await supabase
      .from("assignments")
      .select("id, class_subject_id")
      .eq("id", parsedId.data)
      .single();

    if (lookupError || !existing?.class_subject_id) {
      return { ok: false, error: "الأسيمنت غير موجود" };
    }

    const ownership = await assertTeacherOwnsClassSubject(
      auth.user,
      existing.class_subject_id
    );
    if (!ownership.ok) {
      return ownership;
    }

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

export async function gradeSubmissionAction(input: {
  submissionId: string;
  score: number;
  feedback?: string | null;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const auth = await assertTeacherModuleAction(
      "manage_assignments",
      "teacher_grade_submission"
    );
    if (!auth.ok) {
      return auth;
    }

    const parsed = gradeSubmissionSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ??
          PUBLIC_ERROR_MESSAGES.VALIDATION_FAILED,
      };
    }

    const supabase = await createClient();
    const { data: submissionRow, error: lookupError } = await supabase
      .from("submissions")
      .select("id, assignments(class_subject_id)")
      .eq("id", parsed.data.submissionId)
      .single();

    const assignmentRel = Array.isArray(submissionRow?.assignments)
      ? submissionRow?.assignments[0]
      : submissionRow?.assignments;

    if (lookupError || !assignmentRel?.class_subject_id) {
      return { ok: false, error: "التسليم غير موجود" };
    }

    const ownership = await assertTeacherOwnsClassSubject(
      auth.user,
      assignmentRel.class_subject_id
    );
    if (!ownership.ok) {
      return ownership;
    }

    const { error } = await supabase
      .from("submissions")
      .update({
        score: parsed.data.score,
        feedback: parsed.data.feedback,
      })
      .eq("id", parsed.data.submissionId);

    if (error) {
      logServerError("teacherAssignments.gradeSubmission", error, {
        userId: auth.user.userId,
        submissionId: parsed.data.submissionId,
      });
      return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
    }

    revalidatePath("/teacher/assignments");
    return { ok: true };
  } catch (error) {
    logServerError("teacherAssignments.gradeSubmissionAction", error);
    return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
  }
}
