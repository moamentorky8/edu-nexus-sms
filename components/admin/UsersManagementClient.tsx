"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Search,
  Shield,
  SlidersHorizontal,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import type { AdminUserRow } from "@/app/admin/users/actions";
import { CreateUserModal } from "@/components/admin/CreateUserModal";
import { DeleteUserModal } from "@/components/admin/DeleteUserModal";
import { EditPermissionsModal } from "@/components/admin/EditPermissionsModal";
import { ROLE_LABELS_AR } from "@/lib/auth/roles";
import {
  PERMISSION_LABELS,
  type PermissionKey,
} from "@/lib/security/permissions";
import type { UserRole } from "@/types/database";

type RoleFilter = "all" | UserRole;

interface ToastState {
  type: "success" | "error";
  message: string;
}

const ROLE_TABS: ReadonlyArray<{ key: RoleFilter; label: string }> = [
  { key: "all", label: "الكل" },
  { key: "admin", label: "مديرين" },
  { key: "teacher", label: "مدرسين" },
  { key: "student", label: "طلاب" },
  { key: "parent", label: "أولياء أمور" },
];

const ROLE_BADGE_CLASSES: Record<UserRole, string> = {
  admin: "bg-blue-50 text-[#1D4ED8] border-blue-200",
  teacher: "bg-emerald-50 text-emerald-700 border-emerald-200",
  student: "bg-indigo-50 text-indigo-700 border-indigo-200",
  parent: "bg-amber-50 text-amber-700 border-amber-200",
};

interface UsersManagementClientProps {
  initialUsers: AdminUserRow[];
  currentAdminId: string;
}

export function UsersManagementClient({
  initialUsers,
  currentAdminId,
}: UsersManagementClientProps) {
  const router = useRouter();
  const [users, setUsers] = useState<AdminUserRow[]>(initialUsers);
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("all");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<AdminUserRow | null>(null);
  const [deletingUser, setDeletingUser] = useState<AdminUserRow | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  useEffect(() => {
    setUsers(initialUsers);
  }, [initialUsers]);

  useEffect(() => {
    if (!toast) {
      return;
    }
    const timer = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(timer);
  }, [toast]);

  const roleCounts = useMemo(() => {
    const counts: Record<RoleFilter, number> = {
      all: users.length,
      admin: 0,
      teacher: 0,
      student: 0,
      parent: 0,
    };
    for (const user of users) {
      counts[user.role] += 1;
    }
    return counts;
  }, [users]);

  const filteredUsers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return users.filter((user) => {
      if (roleFilter !== "all" && user.role !== roleFilter) {
        return false;
      }
      if (!query) {
        return true;
      }
      return (
        user.full_name.toLowerCase().includes(query) ||
        (user.email?.toLowerCase().includes(query) ?? false) ||
        (user.phone?.toLowerCase().includes(query) ?? false)
      );
    });
  }, [users, searchQuery, roleFilter]);

  function handleUserCreated(newUser: AdminUserRow) {
    setUsers((prev) => [newUser, ...prev]);
    setToast({
      type: "success",
      message: `تم إنشاء حساب "${newUser.full_name}" بنجاح`,
    });
    router.refresh();
  }

  function handlePermissionsUpdated(
    userId: string,
    permissions: PermissionKey[]
  ) {
    setUsers((prev) =>
      prev.map((item) => (item.id === userId ? { ...item, permissions } : item))
    );
    setToast({
      type: "success",
      message: "تم تحديث صلاحيات المستخدم بنجاح",
    });
    router.refresh();
  }

  function handleUserDeleted(userId: string, fullName: string) {
    setUsers((prev) => prev.filter((item) => item.id !== userId));
    setToast({
      type: "success",
      message: `تم حذف حساب "${fullName}" بنجاح`,
    });
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {toast && (
        <div
          role="status"
          className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm font-semibold shadow-sm ${
            toast.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          <div className="flex items-center gap-2.5">
            {toast.type === "success" ? (
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
            ) : (
              <AlertCircle className="h-5 w-5 shrink-0 text-rose-600" />
            )}
            <span>{toast.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="إغلاق التنبيه"
            className="rounded-lg p-1 opacity-70 transition hover:opacity-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="flex flex-col gap-4 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <h2 className="text-xl font-bold text-slate-900">
              المستخدمين والصلاحيات
            </h2>
            <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-bold text-[#1D4ED8]">
              {users.length}
            </span>
          </div>
          <p className="text-sm text-slate-500">
            إدارة حسابات الإدارة والمعلمين والطلاب وأولياء الأمور وتخصيص
            الصلاحيات
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsCreateOpen(true)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1E40AF]"
        >
          <UserPlus className="h-4 w-4" />
          <span>إضافة مستخدم جديد</span>
        </button>
      </div>

      <div className="space-y-4 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2">
            {ROLE_TABS.map((tab) => {
              const active = roleFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setRoleFilter(tab.key)}
                  className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                    active
                      ? "bg-[#1D4ED8] text-white shadow-sm"
                      : "border border-[#E2E8F0] bg-[#F8FAFC] text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`rounded-md px-1.5 py-0.5 text-[11px] ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-white text-slate-500"
                    }`}
                  >
                    {roleCounts[tab.key]}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:w-80">
            <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث بالاسم أو البريد أو الهاتف..."
              className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] pl-4 pr-10 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#1D4ED8] focus:bg-white focus:ring-4 focus:ring-blue-700/10"
            />
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-[#E2E8F0]">
          <table className="w-full min-w-[820px] text-right text-sm">
            <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-bold text-slate-500">
              <tr>
                <th className="px-4 py-3.5">المستخدم</th>
                <th className="px-4 py-3.5">الهاتف</th>
                <th className="px-4 py-3.5">الدور</th>
                <th className="px-4 py-3.5">الصلاحيات</th>
                <th className="px-4 py-3.5 text-left">الإجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] bg-white">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center">
                    <div className="mx-auto flex max-w-xs flex-col items-center gap-2 text-slate-400">
                      <Users className="h-8 w-8" />
                      <p className="text-sm font-semibold text-slate-600">
                        لا توجد نتائج مطابقة
                      </p>
                      <p className="text-xs">
                        جرّب تغيير نص البحث أو تبويب الدور الوظيفي
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => {
                  const previewPermissions = user.permissions.slice(0, 2);
                  const remainingCount =
                    user.permissions.length - previewPermissions.length;
                  const isSelf = user.id === currentAdminId;

                  return (
                    <tr
                      key={user.id}
                      className="transition hover:bg-[#F8FAFC]/80"
                    >
                      <td className="px-4 py-3.5">
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="font-bold text-slate-900">
                              {user.full_name}
                            </p>
                            {isSelf && (
                              <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-500">
                                حسابك
                              </span>
                            )}
                          </div>
                          {user.email && (
                            <p
                              dir="ltr"
                              className="text-right text-xs text-slate-500"
                            >
                              {user.email}
                            </p>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 text-slate-600">
                        {user.phone ? (
                          <span
                            dir="ltr"
                            className="inline-block font-mono text-xs"
                          >
                            {user.phone}
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>

                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex items-center rounded-lg border px-2.5 py-1 text-xs font-bold ${ROLE_BADGE_CLASSES[user.role]}`}
                        >
                          {ROLE_LABELS_AR[user.role]}
                        </span>
                      </td>

                      <td className="px-4 py-3.5">
                        {user.permissions.length === 0 ? (
                          <span className="text-xs text-slate-400">
                            بدون صلاحيات إدارية
                          </span>
                        ) : (
                          <div className="flex flex-wrap items-center gap-1.5">
                            {previewPermissions.map((perm) => (
                              <span
                                key={perm}
                                className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-semibold text-slate-700"
                              >
                                <Shield className="h-3 w-3 text-[#1D4ED8]" />
                                <span>{PERMISSION_LABELS[perm]}</span>
                              </span>
                            ))}
                            {remainingCount > 0 && (
                              <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-bold text-[#1D4ED8]">
                                +{remainingCount} أخرى
                              </span>
                            )}
                          </div>
                        )}
                      </td>

                      <td className="px-4 py-3.5 text-left">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingUser(user)}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-[#1D4ED8]"
                          >
                            <SlidersHorizontal className="h-3.5 w-3.5" />
                            <span>تعديل الصلاحيات</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setDeletingUser(user)}
                            disabled={isSelf}
                            title={
                              isSelf
                                ? "لا يمكن حذف حسابك الحالي"
                                : "حذف المستخدم"
                            }
                            className="inline-flex items-center gap-1 rounded-xl border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-semibold text-rose-600 transition hover:border-rose-200 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>حذف</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <CreateUserModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onUserCreated={handleUserCreated}
      />

      <EditPermissionsModal
        user={editingUser}
        onClose={() => setEditingUser(null)}
        onPermissionsUpdated={handlePermissionsUpdated}
      />

      <DeleteUserModal
        user={deletingUser}
        onClose={() => setDeletingUser(null)}
        onUserDeleted={handleUserDeleted}
      />
    </div>
  );
}
