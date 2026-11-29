import type { UserRole } from "@/types/database";

export const PERMISSION_KEYS = [
  "manage_users",
  "manage_academics",
  "manage_fees",
  "manage_grades",
  "manage_attendance",
  "manage_lessons",
  "manage_assignments",
  "send_warnings",
] as const;

export type PermissionKey = (typeof PERMISSION_KEYS)[number];

export interface PermissionDefinition {
  key: PermissionKey;
  label: string;
}

export const SYSTEM_PERMISSIONS: readonly PermissionDefinition[] = [
  { key: "manage_users", label: "إدارة المستخدمين والصلاحيات" },
  { key: "manage_academics", label: "إدارة الهيكل الدراسي" },
  { key: "manage_fees", label: "إدارة المصاريف" },
  { key: "manage_grades", label: "رصد الدرجات" },
  { key: "manage_attendance", label: "تسجيل الغياب" },
  { key: "manage_lessons", label: "إدارة الحصص" },
  { key: "manage_assignments", label: "إدارة الأسيمنتات" },
  { key: "send_warnings", label: "إرسال الإنذارات" },
] as const;

export const PERMISSION_LABELS: Record<PermissionKey, string> = {
  manage_users: "إدارة المستخدمين والصلاحيات",
  manage_academics: "إدارة الهيكل الدراسي",
  manage_fees: "إدارة المصاريف",
  manage_grades: "رصد الدرجات",
  manage_attendance: "تسجيل الغياب",
  manage_lessons: "إدارة الحصص",
  manage_assignments: "إدارة الأسيمنتات",
  send_warnings: "إرسال الإنذارات",
};

export const DEFAULT_ROLE_PERMISSIONS: Record<UserRole, PermissionKey[]> = {
  super_admin: [...PERMISSION_KEYS],
  admin: [...PERMISSION_KEYS],
  teacher: [
    "manage_grades",
    "manage_attendance",
    "manage_lessons",
    "manage_assignments",
    "send_warnings",
  ],
  student: [],
  parent: [],
};

export function isPermissionKey(value: unknown): value is PermissionKey {
  return (
    typeof value === "string" &&
    (PERMISSION_KEYS as readonly string[]).includes(value)
  );
}

export function normalizePermissions(
  permissions: readonly string[] | null | undefined
): PermissionKey[] {
  if (!Array.isArray(permissions)) {
    return [];
  }
  const unique = new Set<PermissionKey>();
  for (const item of permissions) {
    if (isPermissionKey(item)) {
      unique.add(item);
    }
  }
  return Array.from(unique);
}

export function hasPermission(
  userRole: UserRole | null | undefined,
  userPermissions: readonly string[] | null | undefined,
  permission: PermissionKey
): boolean {
  if (userRole === "admin" || userRole === "super_admin") {
    return true;
  }
  if (!Array.isArray(userPermissions)) {
    return false;
  }
  return userPermissions.includes(permission);
}
