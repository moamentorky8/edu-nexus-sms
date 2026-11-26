import type { ReactNode } from "react";
import { ROLE_LABELS_AR } from "@/lib/auth/roles";
import { requireRoleAccessOrRedirect } from "@/lib/security/admin-guard";
import { hasPermission } from "@/lib/security/permissions";
import { PortalShell, type PortalNavItem } from "@/components/layout/PortalShell";

export const dynamic = "force-dynamic";

export default async function TeacherLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await requireRoleAccessOrRedirect(["teacher", "admin"]);

  const navItems: PortalNavItem[] = [
    {
      label: "الرئيسية",
      href: "/teacher",
      icon: "dashboard",
      section: "القائمة الرئيسية",
    },
  ];

  if (hasPermission(user.role, user.permissions, "manage_attendance")) {
    navItems.push({
      label: "تسجيل الغياب",
      href: "/teacher/attendance",
      icon: "attendance",
      section: "المهام التعليمية",
    });
  }

  if (hasPermission(user.role, user.permissions, "manage_lessons")) {
    navItems.push({
      label: "الحصص والملفات",
      href: "/teacher/lessons",
      icon: "lessons",
      section: "المهام التعليمية",
    });
  }

  if (hasPermission(user.role, user.permissions, "manage_assignments")) {
    navItems.push({
      label: "الأسيمنتات",
      href: "/teacher/assignments",
      icon: "assignments",
      section: "المهام التعليمية",
    });
  }

  if (hasPermission(user.role, user.permissions, "manage_grades")) {
    navItems.push({
      label: "رصد الدرجات",
      href: "/teacher/grades",
      icon: "grades",
      section: "المهام التعليمية",
    });
  }

  if (hasPermission(user.role, user.permissions, "send_warnings")) {
    navItems.push({
      label: "إرسال الإنذارات",
      href: "/teacher/warnings",
      icon: "warnings",
      section: "المهام التعليمية",
    });
  }

  if (hasPermission(user.role, user.permissions, "manage_users")) {
    navItems.push({
      label: "المستخدمين والصلاحيات",
      href: "/admin/users",
      icon: "users",
      section: "صلاحيات إدارية",
    });
  }

  if (hasPermission(user.role, user.permissions, "manage_academics")) {
    navItems.push({
      label: "الهيكل الدراسي",
      href: "/admin/academics",
      icon: "academics",
      section: "صلاحيات إدارية",
    });
  }

  if (hasPermission(user.role, user.permissions, "manage_fees")) {
    navItems.push({
      label: "المصاريف",
      href: "/admin/fees",
      icon: "fees",
      section: "صلاحيات إدارية",
    });
  }

  return (
    <PortalShell
      portalTitle="بوابة المعلم"
      roleLabel={ROLE_LABELS_AR[user.role]}
      homeHref="/teacher"
      userName={user.fullName}
      userEmail={user.email}
      navItems={navItems}
    >
      {children}
    </PortalShell>
  );
}
