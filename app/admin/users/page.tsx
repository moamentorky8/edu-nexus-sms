import { createAdminClient } from "@/lib/supabase/admin";
import { requirePermissionOrRedirect } from "@/lib/security/admin-guard";
import { logServerError } from "@/lib/security/logger";
import { adminUserRowSchema, validateOutput } from "@/lib/security/validation";
import { UsersManagementClient } from "@/components/admin/UsersManagementClient";
import type { AdminUserRow } from "@/app/admin/users/actions";

export const dynamic = "force-dynamic";

async function listAllAuthUserEmails(): Promise<Map<string, string>> {
  const supabaseAdmin = createAdminClient();
  const emailById = new Map<string, string>();
  const perPage = 1000;
  let page = 1;

  while (true) {
    const { data, error } = await supabaseAdmin.auth.admin.listUsers({
      page,
      perPage,
    });

    if (error) {
      logServerError("adminUsersPage.authUsersList", error, { page });
      break;
    }

    const batch = data?.users ?? [];
    for (const authUser of batch) {
      if (authUser.email) {
        emailById.set(authUser.id, authUser.email);
      }
    }

    if (batch.length < perPage) {
      break;
    }
    page += 1;
  }

  return emailById;
}

export default async function AdminUsersPage() {
  const currentUser = await requirePermissionOrRedirect("manage_users");

  const supabaseAdmin = createAdminClient();
  const [{ data: profiles, error: profilesError }, emailById] =
    await Promise.all([
      supabaseAdmin
        .from("profiles")
        .select("id, full_name, role, phone, permissions, created_at")
        .order("created_at", { ascending: false }),
      listAllAuthUserEmails(),
    ]);

  if (profilesError) {
    logServerError("adminUsersPage.profilesList", profilesError);
  }

  const safeUsers: AdminUserRow[] = (profiles ?? []).map((profile) =>
    validateOutput(adminUserRowSchema, {
      ...profile,
      email: emailById.get(profile.id) ?? null,
    })
  );

  return (
    <UsersManagementClient
      initialUsers={safeUsers}
      currentAdminId={currentUser.userId}
    />
  );
}
