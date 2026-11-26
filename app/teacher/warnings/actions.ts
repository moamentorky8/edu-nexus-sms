"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { PUBLIC_ERROR_MESSAGES, logServerError } from "@/lib/security/logger";
import { sendWarningSchema } from "@/lib/security/validation";
import { assertTeacherModuleAction } from "@/lib/teacher/queries";
import type { WarningSeverity } from "@/types/database";

export async function sendWarningAction(input: {
  student_id: string;
  title: string;
  message: string;
  severity: WarningSeverity;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const auth = await assertTeacherModuleAction(
      "send_warnings",
      "teacher_warnings"
    );
    if (!auth.ok) {
      return auth;
    }

    const parsed = sendWarningSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ??
          PUBLIC_ERROR_MESSAGES.VALIDATION_FAILED,
      };
    }

    const supabase = await createClient();
    const { error } = await supabase.from("warnings").insert({
      student_id: parsed.data.student_id,
      sender_id: auth.user.userId,
      title: parsed.data.title,
      message: parsed.data.message,
      severity: parsed.data.severity,
    });

    if (error) {
      logServerError("teacherWarnings.insert", error, {
        userId: auth.user.userId,
      });
      return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
    }

    revalidatePath("/teacher/warnings");
    return { ok: true };
  } catch (error) {
    logServerError("teacherWarnings.sendWarningAction", error);
    return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
  }
}
