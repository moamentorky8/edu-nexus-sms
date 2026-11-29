"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  UnauthorizedError,
  requireAdmin,
  type AuthenticatedProfile,
} from "@/lib/security/admin-guard";
import { PUBLIC_ERROR_MESSAGES, logServerError } from "@/lib/security/logger";
import { rateLimit } from "@/lib/security/rate-limit";
import {
  recordIdSchema,
  upsertTuitionPaymentSchema,
} from "@/lib/security/validation";
import {
  normalizeTuitionStatus,
  type TuitionPaymentStatus,
} from "@/lib/admin/finance-types";

type ActionResult<T = null> =
  | { ok: true; data?: T }
  | { ok: false; error: string };

async function assertAdminFinanceAccess(): Promise<
  { ok: true; admin: AuthenticatedProfile } | { ok: false; error: string }
> {
  try {
    const admin = await requireAdmin();

    const rateResult = await rateLimit({
      key: "admin_finance_mutation",
      identifier: admin.userId,
      limit: 60,
      windowMs: 60_000,
    });

    if (!rateResult.success) {
      return { ok: false, error: PUBLIC_ERROR_MESSAGES.RATE_LIMITED };
    }

    return { ok: true, admin };
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return {
        ok: false,
        error:
          error.statusCode === 403
            ? PUBLIC_ERROR_MESSAGES.FORBIDDEN
            : PUBLIC_ERROR_MESSAGES.UNAUTHORIZED,
      };
    }
    throw error;
  }
}

export interface UpsertTuitionPaymentInput {
  id?: string | null;
  student_id: string;
  academic_year: string;
  fee_type: string;
  total_amount: number;
  paid_amount: number;
  status?: TuitionPaymentStatus;
  payment_method: string;
  payment_date: string;
  notes?: string | null;
}

export async function upsertTuitionPaymentAction(
  input: UpsertTuitionPaymentInput
): Promise<ActionResult<{ id: string; status: TuitionPaymentStatus }>> {
  try {
    const auth = await assertAdminFinanceAccess();
    if (!auth.ok) return auth;

    const parsed = upsertTuitionPaymentSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ??
          PUBLIC_ERROR_MESSAGES.VALIDATION_FAILED,
      };
    }

    const supabaseAdmin = createAdminClient();

    const { data: studentProfile, error: studentError } = await supabaseAdmin
      .from("profiles")
      .select("id, role")
      .eq("id", parsed.data.student_id)
      .single();

    if (
      studentError ||
      !studentProfile ||
      studentProfile.role !== "student"
    ) {
      return { ok: false, error: "الطالب المحدد غير موجود أو غير صالح" };
    }

    const computedStatus = normalizeTuitionStatus(
      parsed.data.status,
      parsed.data.total_amount,
      parsed.data.paid_amount
    );
    const remainingAmount = Number(
      Math.max(0, parsed.data.total_amount - parsed.data.paid_amount).toFixed(2)
    );

    const basePayload = {
      student_id: parsed.data.student_id,
      academic_year: parsed.data.academic_year,
      fee_type: parsed.data.fee_type,
      total_amount: parsed.data.total_amount,
      paid_amount: parsed.data.paid_amount,
      status: computedStatus,
      payment_method: parsed.data.payment_method,
      payment_date: parsed.data.payment_date,
      notes: parsed.data.notes ?? null,
    };

    const payloadWithRemaining = {
      ...basePayload,
      remaining_amount: remainingAmount,
    };

    let savedId = parsed.data.id ?? "";

    if (parsed.data.id) {
      let updateRes = await supabaseAdmin
        .from("tuition_payments")
        .update(payloadWithRemaining)
        .eq("id", parsed.data.id)
        .select("id")
        .single();

      if (updateRes.error?.code === "428C9") {
        updateRes = await supabaseAdmin
          .from("tuition_payments")
          .update(basePayload)
          .eq("id", parsed.data.id)
          .select("id")
          .single();
      }

      if (updateRes.error || !updateRes.data) {
        logServerError("adminFinance.updatePayment", updateRes.error, {
          adminId: auth.admin.userId,
          id: parsed.data.id,
        });
        return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
      }
      savedId = updateRes.data.id;
    } else {
      let insertRes = await supabaseAdmin
        .from("tuition_payments")
        .insert(payloadWithRemaining)
        .select("id")
        .single();

      if (insertRes.error?.code === "428C9") {
        insertRes = await supabaseAdmin
          .from("tuition_payments")
          .insert(basePayload)
          .select("id")
          .single();
      }

      if (insertRes.error || !insertRes.data) {
        logServerError("adminFinance.createPayment", insertRes.error, {
          adminId: auth.admin.userId,
        });
        return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
      }
      savedId = insertRes.data.id;
    }

    revalidatePath("/admin/finance");
    revalidatePath("/admin/payments");
    revalidatePath("/admin/fees");
    revalidatePath("/admin");

    return { ok: true, data: { id: savedId, status: computedStatus } };
  } catch (error) {
    logServerError("adminFinance.upsertTuitionPaymentAction", error);
    return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
  }
}

export async function deleteTuitionPaymentAction(
  id: string
): Promise<ActionResult> {
  try {
    const auth = await assertAdminFinanceAccess();
    if (!auth.ok) return auth;

    const parsedId = recordIdSchema.safeParse(id);
    if (!parsedId.success) {
      return { ok: false, error: PUBLIC_ERROR_MESSAGES.VALIDATION_FAILED };
    }

    const supabaseAdmin = createAdminClient();
    const { error } = await supabaseAdmin
      .from("tuition_payments")
      .delete()
      .eq("id", parsedId.data);

    if (error) {
      logServerError("adminFinance.deletePayment", error, {
        adminId: auth.admin.userId,
        id: parsedId.data,
      });
      return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
    }

    revalidatePath("/admin/finance");
    revalidatePath("/admin/payments");
    revalidatePath("/admin/fees");
    revalidatePath("/admin");

    return { ok: true };
  } catch (error) {
    logServerError("adminFinance.deleteTuitionPaymentAction", error);
    return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
  }
}
