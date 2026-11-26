import type { UserRole } from "@/types/database";

export const ROLE_DASHBOARD_PATHS: Record<UserRole, string> = {
  admin: "/admin",
  teacher: "/teacher",
  student: "/student",
  parent: "/parent",
};

export const ROLE_LABELS_AR: Record<UserRole, string> = {
  admin: "مدير النظام",
  teacher: "المعلم",
  student: "الطالب",
  parent: "ولي الأمر",
};

export const PROTECTED_ROLE_PREFIXES = Object.values(ROLE_DASHBOARD_PATHS);

export function isUserRole(value: unknown): value is UserRole {
  return (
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
