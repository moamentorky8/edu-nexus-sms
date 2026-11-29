"use server";

import { headers } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { ROLE_DASHBOARD_PATHS, isUserRole } from "@/lib/auth/roles";
import { PUBLIC_ERROR_MESSAGES, logServerError } from "@/lib/security/logger";
import { getClientIp, rateLimit } from "@/lib/security/rate-limit";
import {
  loginRedirectSchema,
  loginSchema,
  validateOutput,
} from "@/lib/security/validation";

export type LoginActionState =
  | { ok: true; redirectTo: string }
  | { ok: false; error: string };

export async function loginAction(input: {
  email: string;
  password: string;
}): Promise<LoginActionState> {
  try {
    const requestHeaders = await headers();
    const clientIp = getClientIp(requestHeaders);

    const rateLimitResult = await rateLimit({
      key: "login",
      identifier: clientIp,
      limit: 5,
      windowMs: 60_000,
    });

    if (!rateLimitResult.success) {
      return {
        ok: false,
        error: PUBLIC_ERROR_MESSAGES.LOGIN_RATE_LIMITED,
      };
    }

    const parsedInput = loginSchema.safeParse(input);
    if (!parsedInput.success) {
      const firstIssue = parsedInput.error.issues[0]?.message;
      return {
        ok: false,
        error: firstIssue ?? PUBLIC_ERROR_MESSAGES.VALIDATION_FAILED,
      };
    }

    if (
      !process.env.NEXT_PUBLIC_SUPABASE_URL ||
      !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_URL.includes("your-project-id")
    ) {
      return {
        ok: false,
        error: "يرجى إضافة بيانات Supabase في ملف .env.local أولاً",
      };
    }

    const supabase = await createClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: parsedInput.data.email,
      password: parsedInput.data.password,
    });

    if (error || !data.user) {
      return {
        ok: false,
        error: PUBLIC_ERROR_MESSAGES.INVALID_CREDENTIALS,
      };
    }

    const adminSupabase = createAdminClient();
    let profile: { role: string; is_suspended?: boolean | null } | null = null;
    let profileError: { code?: string; message?: string } | null = null;

    const profileRes = await adminSupabase
      .from("profiles")
      .select("role, is_suspended")
      .eq("id", data.user.id)
      .single();

    if (profileRes.error?.code === "42703") {
      const fallbackRes = await adminSupabase
        .from("profiles")
        .select("role")
        .eq("id", data.user.id)
        .single();
      profile = fallbackRes.data
        ? { ...fallbackRes.data, is_suspended: false }
        : null;
      profileError = fallbackRes.error;
    } else {
      profile = profileRes.data;
      profileError = profileRes.error;
    }

    if (profileError || !profile || !isUserRole(profile.role)) {
      if (profileError) {
        logServerError("loginAction.profileLookup", profileError, {
          userId: data.user.id,
        });
      }
      await supabase.auth.signOut();
      return {
        ok: false,
        error: "تعذر تحديد صلاحيات الحساب، يرجى التواصل مع إدارة المدرسة",
      };
    }

    const targetRedirect = profile.is_suspended
      ? "/suspended"
      : ROLE_DASHBOARD_PATHS[profile.role];

    const safeOutput = validateOutput(loginRedirectSchema, {
      redirectTo: targetRedirect,
    });

    return {
      ok: true,
      redirectTo: safeOutput.redirectTo,
    };
  } catch (error) {
    logServerError("loginAction.unexpected", error);
    return {
      ok: false,
      error: PUBLIC_ERROR_MESSAGES.GENERIC,
    };
  }
}
