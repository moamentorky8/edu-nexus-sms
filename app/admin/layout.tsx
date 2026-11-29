import type { ReactNode } from "react";
import { ROLE_LABELS_AR, isAdminRole } from "@/lib/auth/roles";
import { requireAnyPermissionOrRedirect } from "@/lib/security/admin-guard";
import { hasPermission, type PermissionKey } from "@/lib/security/permissions";
import { PortalShell, type PortalNavItem } from "@/components/layout/PortalShell";

const ADMIN_DELEGATABLE_PERMISSIONS: readonly PermissionKey[] = [
  "manage_users",
  "manage_academics",
  "manage_fees",
  "send_warnings",
];

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await requireAnyPermissionOrRedirect(
    ADMIN_DELEGATABLE_PERMISSIONS
  );

  const isAdmin = isAdminRole(user.role);
  const navItems: PortalNavItem[] = [];

  if (isAdmin) {
    navItems.push({
      label: "الرئيسية",
      href: "/admin",
      icon: "dashboard",
    });
  } else if (user.role === "teacher") {
    navItems.push({
      label: "لوحة المعلم",
      href: "/teacher",
      icon: "dashboard",
    });
  }

  if (hasPermission(user.role, user.permissions, "manage_academics")) {
    navItems.push({
      label: "الهيكل الدراسي",
      href: "/admin/academics",
      icon: "academics",
    });
  }

  if (hasPermission(user.role, user.permissions, "manage_users")) {
    navItems.push({
      label: "المستخدمين والصلاحيات",
      href: "/admin/users",
      icon: "users",
    });
  }

  if (isAdmin) {
    navItems.push({
      label: "المالية والمصاريف",
      href: "/admin/payments",
      icon: "fees",
    });
  }

  if (hasPermission(user.role, user.permissions, "send_warnings")) {
    navItems.push({
      label: "الإنذارات",
      href: isAdmin ? "/admin/warnings" : "/teacher/warnings",
      icon: "warnings",
    });
  }

  if (isAdmin) {
    navItems.push({
      label: "سجل التدقيق",
      href: "/admin/audit-logs",
      icon: "audit",
    });
  }

  return (
    <PortalShell
      portalTitle={isAdmin ? "لوحة تحكم الإدارة" : "الإدارة المفوضة"}
      roleLabel={ROLE_LABELS_AR[user.role]}
      homeHref={isAdmin ? "/admin" : "/teacher"}
      userName={user.fullName}
      userEmail={user.email}
      navItems={navItems}
    >
      {children}
    </PortalShell>
  );
}
