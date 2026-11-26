"use server";

import { revalidatePath } from "next/cache";
import type { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  UnauthorizedError,
  requirePermission,
  type AdminContext,
} from "@/lib/security/admin-guard";
import { PUBLIC_ERROR_MESSAGES, logServerError } from "@/lib/security/logger";
import { type PermissionKey } from "@/lib/security/permissions";
import { rateLimit } from "@/lib/security/rate-limit";
import {
  adminUserRowSchema,
  createUserWithPermissionsSchema,
  deleteUserOutputSchema,
  updatePermissionsOutputSchema,
  updateUserPermissionsSchema,
  userIdSchema,
  validateOutput,
} from "@/lib/security/validation";
import type { UserRole } from "@/types/database";

export type AdminUserRow = z.infer<typeof adminUserRowSchema>;

export interface CreateUserInput {
  full_name: string;
  email: string;
  password: string;
  phone?: string | null;
  role: UserRole;
  permissions: PermissionKey[];
}

type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string };

async function assertAdminActionAccess(): Promise<
  { ok: true; admin: AdminContext } | { ok: false; error: string }
> {
  try {
    const admin = await requirePermission("manage_users");

    const rateResult = await rateLimit({
      key: "admin_users_mutation",
      identifier: admin.userId,
      limit: 30,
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

function normalizeCreateUserPayload(input: FormData | CreateUserInput) {
  if (input instanceof FormData) {
    return {
      full_name: String(input.get("full_name") ?? ""),
      email: String(input.get("email") ?? ""),
      password: String(input.get("password") ?? ""),
      phone: input.get("phone") ? String(input.get("phone")) : null,
      role: String(input.get("role") ?? ""),
      permissions: input.getAll("permissions").map(String),
    };
  }
  return input;
}

export async function createUserAction(
  input: FormData | CreateUserInput
): Promise<ActionResult<AdminUserRow>> {
  try {
    const authCheck = await assertAdminActionAccess();
    if (!authCheck.ok) {
      return authCheck;
    }

    const parsed = createUserWithPermissionsSchema.safeParse(
      normalizeCreateUserPayload(input)
    );
    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ??
          PUBLIC_ERROR_MESSAGES.VALIDATION_FAILED,
      };
    }

    const { full_name, email, password, phone, role, permissions } =
      parsed.data;

    const supabaseAdmin = createAdminClient();
    const { data: createdAuth, error: authError } =
      await supabaseAdmin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { full_name },
      });

    if (authError || !createdAuth.user) {
      const errorMessage = authError?.message?.toLowerCase() ?? "";
      if (
        errorMessage.includes("already") ||
        errorMessage.includes("registered") ||
        errorMessage.includes("exists")
      ) {
        return { ok: false, error: "هذا البريد الإلكتروني مسجل مسبقاً" };
      }

      logServerError("adminUsers.createAuthUser", authError, {
        adminId: authCheck.admin.userId,
      });
      return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
    }

    const newUserId = createdAuth.user.id;

    const { data: insertedProfile, error: profileError } = await supabaseAdmin
      .from("profiles")
      .insert({
        id: newUserId,
        full_name,
        role,
        phone: phone || null,
        permissions,
      })
      .select("id, full_name, role, phone, permissions, created_at")
      .single();

    if (profileError || !insertedProfile) {
      logServerError("adminUsers.insertProfile", profileError, {
        adminId: authCheck.admin.userId,
        targetUserId: newUserId,
      });
      await supabaseAdmin.auth.admin.deleteUser(newUserId).catch((err) => {
        logServerError("adminUsers.rollbackAuthUser", err, {
          targetUserId: newUserId,
        });
      });
      return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
    }

    const safeUser = validateOutput(adminUserRowSchema, {
      ...insertedProfile,
      email: createdAuth.user.email ?? email,
    });

    revalidatePath("/admin/users");
    revalidatePath("/admin");

    return { ok: true, data: safeUser };
  } catch (error) {
    logServerError("adminUsers.createUserAction", error);
    return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
  }
}

export async function updateUserPermissionsAction(
  userId: string,
  permissions: PermissionKey[]
): Promise<ActionResult<{ userId: string; permissions: PermissionKey[] }>> {
  try {
    const authCheck = await assertAdminActionAccess();
    if (!authCheck.ok) {
      return authCheck;
    }

    const parsed = updateUserPermissionsSchema.safeParse({
      userId,
      permissions,
    });
    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ??
          PUBLIC_ERROR_MESSAGES.VALIDATION_FAILED,
      };
    }

    const supabaseAdmin = createAdminClient();
    const { data: updatedProfile, error: updateError } = await supabaseAdmin
      .from("profiles")
      .update({ permissions: parsed.data.permissions })
      .eq("id", parsed.data.userId)
      .select("id, permissions")
      .single();

    if (updateError || !updatedProfile) {
      logServerError("adminUsers.updatePermissions", updateError, {
        adminId: authCheck.admin.userId,
        targetUserId: parsed.data.userId,
      });
      return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
    }

    const safeOutput = validateOutput(updatePermissionsOutputSchema, {
      userId: updatedProfile.id,
      permissions: updatedProfile.permissions ?? [],
    });

    revalidatePath("/admin/users");

    return { ok: true, data: safeOutput };
  } catch (error) {
    logServerError("adminUsers.updateUserPermissionsAction", error);
    return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
  }
}

export async function deleteUserAction(
  userId: string
): Promise<ActionResult<{ userId: string }>> {
  try {
    const authCheck = await assertAdminActionAccess();
    if (!authCheck.ok) {
      return authCheck;
    }

    const parsedId = userIdSchema.safeParse(userId);
    if (!parsedId.success) {
      return {
        ok: false,
        error:
          parsedId.error.issues[0]?.message ??
          PUBLIC_ERROR_MESSAGES.VALIDATION_FAILED,
      };
    }

    if (parsedId.data === authCheck.admin.userId) {
      return {
        ok: false,
        error: "لا يمكنك حذف حسابك الشخصي أثناء تسجيل الدخول",
      };
    }

    const supabaseAdmin = createAdminClient();
    const { error: deleteError } = await supabaseAdmin.auth.admin.deleteUser(
      parsedId.data
    );

    if (deleteError) {
      logServerError("adminUsers.deleteAuthUser", deleteError, {
        adminId: authCheck.admin.userId,
        targetUserId: parsedId.data,
      });
      return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
    }

    const safeOutput = validateOutput(deleteUserOutputSchema, {
      userId: parsedId.data,
    });

    revalidatePath("/admin/users");
    revalidatePath("/admin");

    return { ok: true, data: safeOutput };
  } catch (error) {
    logServerError("adminUsers.deleteUserAction", error);
    return { ok: false, error: PUBLIC_ERROR_MESSAGES.GENERIC };
  }
}
