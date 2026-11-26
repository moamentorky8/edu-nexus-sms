import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ROLE_DASHBOARD_PATHS, isUserRole } from "@/lib/auth/roles";
import { logServerError } from "@/lib/security/logger";
import {
  hasPermission,
  isPermissionKey,
  type PermissionKey,
} from "@/lib/security/permissions";
import {
  adminSessionProfileSchema,
  validateOutput,
} from "@/lib/security/validation";
import type { UserRole } from "@/types/database";

export class UnauthorizedError extends Error {
  readonly redirectTo: string;
  readonly statusCode: number;

  constructor(
    message = "Unauthorized",
    redirectTo = "/login",
    statusCode = 401
  ) {
    super(message);
    this.name = "UnauthorizedError";
    this.redirectTo = redirectTo;
    this.statusCode = statusCode;
  }
}

export interface AuthenticatedProfile {
  userId: string;
  email: string | null;
  fullName: string;
  role: UserRole;
  permissions: PermissionKey[];
}

export type AdminContext = AuthenticatedProfile;

async function fetchAuthenticatedProfile(): Promise<AuthenticatedProfile> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) {
    logServerError("authGuard.getUser", authError);
  }

  if (!user) {
    throw new UnauthorizedError("Unauthorized", "/login", 401);
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, full_name, role, permissions")
    .eq("id", user.id)
    .single();

  if (profileError || !profile || !isUserRole(profile.role)) {
    if (profileError) {
      logServerError("authGuard.profileLookup", profileError, {
        userId: user.id,
      });
    }
    throw new UnauthorizedError("Unauthorized", "/login", 401);
  }

  const safeProfile = validateOutput(adminSessionProfileSchema, profile);

  return {
    userId: safeProfile.id,
    email: user.email ?? null,
    fullName: safeProfile.full_name,
    role: safeProfile.role,
    permissions: safeProfile.permissions,
  };
}

export async function requireAdmin(): Promise<AuthenticatedProfile> {
  const profile = await fetchAuthenticatedProfile();

  if (profile.role !== "admin") {
    throw new UnauthorizedError(
      "Unauthorized",
      ROLE_DASHBOARD_PATHS[profile.role],
      403
    );
  }

  return profile;
}

export async function requirePermission(
  permission: PermissionKey | string
): Promise<AuthenticatedProfile> {
  const profile = await fetchAuthenticatedProfile();

  if (profile.role === "admin") {
    return profile;
  }

  if (
    !isPermissionKey(permission) ||
    !hasPermission(profile.role, profile.permissions, permission)
  ) {
    throw new UnauthorizedError(
      "Unauthorized",
      ROLE_DASHBOARD_PATHS[profile.role],
      403
    );
  }

  return profile;
}

export async function requireAnyPermission(
  permissions: readonly PermissionKey[]
): Promise<AuthenticatedProfile> {
  const profile = await fetchAuthenticatedProfile();

  if (profile.role === "admin") {
    return profile;
  }

  const allowed = permissions.some((permission) =>
    hasPermission(profile.role, profile.permissions, permission)
  );

  if (!allowed) {
    throw new UnauthorizedError(
      "Unauthorized",
      ROLE_DASHBOARD_PATHS[profile.role],
      403
    );
  }

  return profile;
}

export async function requireRoleAccess(
  allowedRoles: readonly UserRole[]
): Promise<AuthenticatedProfile> {
  const profile = await fetchAuthenticatedProfile();

  if (!allowedRoles.includes(profile.role)) {
    throw new UnauthorizedError(
      "Unauthorized",
      ROLE_DASHBOARD_PATHS[profile.role],
      403
    );
  }

  return profile;
}

export async function requireAdminOrRedirect(): Promise<AuthenticatedProfile> {
  try {
    return await requireAdmin();
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      redirect(error.redirectTo);
    }
    throw error;
  }
}

export async function requirePermissionOrRedirect(
  permission: PermissionKey | string
): Promise<AuthenticatedProfile> {
  try {
    return await requirePermission(permission);
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      redirect(error.redirectTo);
    }
    throw error;
  }
}

export async function requireAnyPermissionOrRedirect(
  permissions: readonly PermissionKey[]
): Promise<AuthenticatedProfile> {
  try {
    return await requireAnyPermission(permissions);
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      redirect(error.redirectTo);
    }
    throw error;
  }
}

export async function requireRoleAccessOrRedirect(
  allowedRoles: readonly UserRole[]
): Promise<AuthenticatedProfile> {
  try {
    return await requireRoleAccess(allowedRoles);
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      redirect(error.redirectTo);
    }
    throw error;
  }
}
