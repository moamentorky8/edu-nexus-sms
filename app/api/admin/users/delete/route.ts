import { NextResponse, type NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { createClient as createSupabaseAdminClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { recordAuditLog } from "@/lib/security/audit-log";
import { PUBLIC_ERROR_MESSAGES, logServerError } from "@/lib/security/logger";
import { rateLimit } from "@/lib/security/rate-limit";
import { permanentDeleteUserSchema } from "@/lib/security/validation";
import type { Database } from "@/types/database";

function createServiceRoleClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    throw new Error("Missing Supabase service role environment variables");
  }
  return createSupabaseAdminClient<Database>(url, serviceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

async function handleDeleteUser(request: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: PUBLIC_ERROR_MESSAGES.UNAUTHORIZED },
        { status: 401 }
      );
    }

    const supabaseAdmin = createServiceRoleClient();

    let callerProfile: {
      id: string;
      role: string;
      is_suspended?: boolean | null;
    } | null = null;

    const callerRes = await supabaseAdmin
      .from("profiles")
      .select("id, role, is_suspended")
      .eq("id", user.id)
      .single();

    if (callerRes.error?.code === "42703") {
      const fallbackRes = await supabaseAdmin
        .from("profiles")
        .select("id, role")
        .eq("id", user.id)
        .single();
      callerProfile = fallbackRes.data
        ? { ...fallbackRes.data, is_suspended: false }
        : null;
    } else {
      callerProfile = callerRes.data;
    }

    if (!callerProfile || callerProfile.is_suspended) {
      return NextResponse.json(
        { error: PUBLIC_ERROR_MESSAGES.FORBIDDEN },
        { status: 403 }
      );
    }

    if (callerProfile.role !== "super_admin") {
      return NextResponse.json(
        { error: "صلاحية الحذف النهائي متاحة للسوبر أدمن فقط (403 Forbidden)" },
        { status: 403 }
      );
    }

    const rateResult = await rateLimit({
      key: "super_admin_delete_user",
      identifier: user.id,
      limit: 20,
      windowMs: 60_000,
    });

    if (!rateResult.success) {
      return NextResponse.json(
        { error: PUBLIC_ERROR_MESSAGES.RATE_LIMITED },
        { status: 429 }
      );
    }

    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      return NextResponse.json(
        { error: PUBLIC_ERROR_MESSAGES.VALIDATION_FAILED },
        { status: 400 }
      );
    }

    const parsed = permanentDeleteUserSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ??
            PUBLIC_ERROR_MESSAGES.VALIDATION_FAILED,
        },
        { status: 400 }
      );
    }

    const targetUserId = parsed.data.userId;

    if (targetUserId === user.id) {
      return NextResponse.json(
        { error: "لا يمكنك حذف حسابك الشخصي" },
        { status: 400 }
      );
    }

    const [targetProfileRes, targetAuthRes] = await Promise.all([
      supabaseAdmin
        .from("profiles")
        .select("id, full_name, role")
        .eq("id", targetUserId)
        .maybeSingle(),
      supabaseAdmin.auth.admin.getUserById(targetUserId),
    ]);

    const targetProfile = targetProfileRes.data;
    const targetEmail = targetAuthRes.data?.user?.email ?? null;

    if (!targetProfile && !targetAuthRes.data?.user) {
      return NextResponse.json(
        { error: "المستخدم المطلوب حذفه غير موجود" },
        { status: 404 }
      );
    }

    if (targetProfile?.role === "super_admin") {
      return NextResponse.json(
        { error: "لا يمكن حذف حساب سوبر أدمن" },
        { status: 403 }
      );
    }

    await Promise.all([
      supabaseAdmin
        .from("class_subjects")
        .update({ teacher_id: null })
        .eq("teacher_id", targetUserId),
      supabaseAdmin
        .from("warnings")
        .update({ sender_id: null })
        .eq("sender_id", targetUserId),
      supabaseAdmin
        .from("parent_student")
        .delete()
        .or(`parent_id.eq.${targetUserId},student_id.eq.${targetUserId}`),
      supabaseAdmin
        .from("warnings")
        .delete()
        .eq("student_id", targetUserId),
      supabaseAdmin
        .from("tuition_payments")
        .delete()
        .eq("student_id", targetUserId),
      supabaseAdmin
        .from("fees")
        .delete()
        .eq("student_id", targetUserId),
      supabaseAdmin
        .from("submissions")
        .delete()
        .eq("student_id", targetUserId),
      supabaseAdmin
        .from("attendance")
        .delete()
        .eq("student_id", targetUserId),
      supabaseAdmin
        .from("student_grades")
        .delete()
        .eq("student_id", targetUserId),
    ]);

    if (targetProfile) {
      const { error: profileDeleteError } = await supabaseAdmin
        .from("profiles")
        .delete()
        .eq("id", targetUserId);

      if (profileDeleteError) {
        logServerError("apiAdminUsersDelete.profileDelete", profileDeleteError, {
          actorId: user.id,
          targetUserId,
        });
        return NextResponse.json(
          { error: PUBLIC_ERROR_MESSAGES.GENERIC },
          { status: 500 }
        );
      }
    }

    const { error: authDeleteError } =
      await supabaseAdmin.auth.admin.deleteUser(targetUserId);

    if (authDeleteError) {
      logServerError("apiAdminUsersDelete.authDelete", authDeleteError, {
        actorId: user.id,
        targetUserId,
      });
      return NextResponse.json(
        { error: PUBLIC_ERROR_MESSAGES.GENERIC },
        { status: 500 }
      );
    }

    await recordAuditLog({
      actorId: user.id,
      actorEmail: user.email ?? null,
      action: "PERMANENT_DELETE_USER",
      targetUserId,
      targetEmail,
      details: {
        full_name: targetProfile?.full_name ?? null,
        role: targetProfile?.role ?? null,
      },
    });

    revalidatePath("/admin/users");
    revalidatePath("/admin/audit-logs");
    revalidatePath("/admin/payments");
    revalidatePath("/admin");

    return NextResponse.json({ ok: true, userId: targetUserId }, { status: 200 });
  } catch (error) {
    logServerError("apiAdminUsersDelete.unexpected", error);
    return NextResponse.json(
      { error: PUBLIC_ERROR_MESSAGES.GENERIC },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  return handleDeleteUser(request);
}

export async function POST(request: NextRequest) {
  return handleDeleteUser(request);
}
