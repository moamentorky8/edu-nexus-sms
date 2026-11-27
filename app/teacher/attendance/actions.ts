"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { PUBLIC_ERROR_MESSAGES, logServerError } from "@/lib/security/logger";
import { saveAttendanceSchema } from "@/lib/security/validation";
import {
  assertTeacherModuleAction,
  assertTeacherOwnsClassSubject,
} from "@/lib/teacher/queries";
import type { AttendanceStatus } from "@/types/database";

export async function saveAttendanceAction(input: {
  class_subject_id: string;
  date: string;
  session_number: number;
  records: Array<{
    student_id: string;
    status: AttendanceStatus;
    note?: string | null;
  }>;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const auth = await assertTeacherModuleAction(
      "manage_attendance",
      "teacher_attendance"
    );
    if (!auth.ok) {
      return auth;
    }

    const parsed = saveAttendanceSchema.safeParse(input);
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
    const payload = parsed.data.records.map((record) => ({
      student_id: record.student_id,
      class_subject_id: parsed.data.class_subject_id,
      date: parsed.data.date,
      session_number: parsed.data.session_number,
      status: record.status,
      note: record.note ?? null,
    }));

    const { error } = await supabase.from("attendance").upsert(payload, {
      onConflict: "student_id,class_subject_id,date,session_number",
    });

    if (error) {
      logServerError("teacherAttendance.upsert", error, {
        userId: auth.user.userId,
        classSubjectId: parsed.data.class_subject_id,
      });
      return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
    }

    revalidatePath("/teacher/attendance");
    return { ok: true };
  } catch (error) {
    logServerError("teacherAttendance.saveAttendanceAction", error);
    return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
  }
}
