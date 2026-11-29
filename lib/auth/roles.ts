import type { UserRole } from "@/types/database";

export const ROLE_DASHBOARD_PATHS: Record<UserRole, string> = {
  super_admin: "/admin",
  admin: "/admin",
  teacher: "/teacher",
  student: "/student",
  parent: "/parent",
};

export const ROLE_LABELS_AR: Record<UserRole, string> = {
  super_admin: "سوبر أدمن",
  admin: "مدير النظام",
  teacher: "المعلم",
  student: "الطالب",
  parent: "ولي الأمر",
};

export const PROTECTED_ROLE_PREFIXES = Array.from(
  new Set(Object.values(ROLE_DASHBOARD_PATHS))
);

export function isAdminRole(role: UserRole | string | null | undefined): boolean {
  return role === "admin" || role === "super_admin";
}

export function isUserRole(value: unknown): value is UserRole {
  return (
    value === "super_admin" ||
    value === "admin" ||
    value === "teacher" ||
    value === "student" ||
    value === "parent"
  );
}

export function isProtectedPath(pathname: string): boolean {
  return PROTECTED_ROLE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}
