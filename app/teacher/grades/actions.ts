"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { PUBLIC_ERROR_MESSAGES, logServerError } from "@/lib/security/logger";
import { saveGradesSchema } from "@/lib/security/validation";
import {
  assertTeacherModuleAction,
  assertTeacherOwnsClassSubject,
} from "@/lib/teacher/queries";

export async function saveStudentGradesAction(input: {
  class_subject_id: string;
  records: Array<{
    student_id: string;
    coursework: number;
    midterm: number;
    final_exam: number;
  }>;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const auth = await assertTeacherModuleAction(
      "manage_grades",
      "teacher_grades"
    );
    if (!auth.ok) {
      return auth;
    }

    const parsed = saveGradesSchema.safeParse(input);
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

    const supabase = await createClient();
    const nowIso = new Date().toISOString();
    const payload = parsed.data.records.map((record) => ({
      student_id: record.student_id,
      class_subject_id: parsed.data.class_subject_id,
      coursework: record.coursework,
      midterm: record.midterm,
      final_exam: record.final_exam,
      updated_at: nowIso,
    }));

    const { error } = await supabase.from("student_grades").upsert(payload, {
      onConflict: "student_id,class_subject_id",
    });

    if (error) {
      logServerError("teacherGrades.upsert", error, {
        userId: auth.user.userId,
        classSubjectId: parsed.data.class_subject_id,
      });
      return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
    }

    revalidatePath("/teacher/grades");
    return { ok: true };
  } catch (error) {
    logServerError("teacherGrades.saveStudentGradesAction", error);
    return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
  }
}
