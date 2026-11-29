"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  Ban,
  BookOpen,
  CheckCircle2,
  Crown,
  FileClock,
  GraduationCap,
  Loader2,
  Search,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import {
  toggleUserSuspensionAction,
  type AdminUserRow,
  type ClassSelectOption,
  type StudentSelectOption,
  type SubjectSelectOption,
} from "@/app/admin/users/actions";
import { CreateUserModal } from "@/components/admin/CreateUserModal";
import { DeleteUserModal } from "@/components/admin/DeleteUserModal";
import { EditPermissionsModal } from "@/components/admin/EditPermissionsModal";
import { EditUserRelationsModal } from "@/components/admin/EditUserRelationsModal";
import { TeacherAssignmentsModal } from "@/components/admin/TeacherAssignmentsModal";
import { isAdminRole } from "@/lib/auth/roles";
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
  { key: "super_admin", label: "سوبر أدمن" },
  { key: "admin", label: "مديرين" },
  { key: "teacher", label: "مدرسين" },
  { key: "student", label: "طلاب" },
  { key: "parent", label: "أولياء أمور" },
];

const ROLE_BADGE_CONFIG: Record<
  UserRole,
  { label: string; className: string }
> = {
  super_admin: {
    label: "Super Admin • سوبر أدمن",
    className: "bg-purple-50 text-purple-700 border-purple-200",
  },
  admin: {
    label: "Admin • مدير النظام",
    className: "bg-blue-50 text-[#1D4ED8] border-blue-200",
  },
  teacher: {
    label: "المعلم",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  student: {
    label: "الطالب",
    className: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
  parent: {
    label: "ولي الأمر",
    className: "bg-amber-50 text-amber-700 border-amber-200",
  },
};

interface UsersManagementClientProps {
  initialUsers: AdminUserRow[];
  currentAdminId: string;
  currentUserRole: UserRole;
  suspensionColumnAvailable: boolean;
  classOptions: ClassSelectOption[];
  subjectOptions: SubjectSelectOption[];
  studentOptions: StudentSelectOption[];
}

export function UsersManagementClient({
  initialUsers,
  currentAdminId,
  currentUserRole,
  suspensionColumnAvailable,
  classOptions,
  subjectOptions,
  studentOptions,
}: UsersManagementClientProps) {
  const router = useRouter();
  const [users, setUsers] = useState<AdminUserRow[]>(initialUsers);
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("all");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<AdminUserRow | null>(null);
  const [relationsUser, setRelationsUser] = useState<AdminUserRow | null>(null);
  const [teacherAssignUserId, setTeacherAssignUserId] = useState<string | null>(
    null
  );
  const [deletingUser, setDeletingUser] = useState<AdminUserRow | null>(null);
  const [togglingUserId, setTogglingUserId] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  const isCallerSuperAdmin = currentUserRole === "super_admin";
  const isCallerAdminOrSuper = isAdminRole(currentUserRole);

  useEffect(() => {
    setUsers(initialUsers);
  }, [initialUsers]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(timer);
  }, [toast]);

  const teacherAssignUser = useMemo(
    () => users.find((u) => u.id === teacherAssignUserId) ?? null,
    [users, teacherAssignUserId]
  );

  const roleCounts = useMemo(() => {
    const counts: Record<RoleFilter, number> = {
      all: users.length,
      super_admin: 0,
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
      if (!query) return true;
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

  function handleStudentClassUpdated(
    studentId: string,
    classId: string,
    classLabel: string
  ) {
    setUsers((prev) =>
      prev.map((item) =>
        item.id === studentId
          ? { ...item, class_id: classId, class_label: classLabel }
          : item
      )
    );
    setToast({
      type: "success",
      message: "تم تحديث الفصل الدراسي للطالب بنجاح",
    });
    router.refresh();
  }

  function handleParentStudentsUpdated(
    parentId: string,
    studentIds: string[],
    studentNames: string[]
  ) {
    setUsers((prev) =>
      prev.map((item) =>
        item.id === parentId
          ? {
              ...item,
              linked_student_ids: studentIds,
              linked_student_names: studentNames,
            }
          : item
      )
    );
    setToast({
      type: "success",
      message: "تم تحديث ارتباط الأبناء بنجاح",
    });
    router.refresh();
  }

  function handleTeacherAssigned(
    teacherId: string,
    assignment: {
      id: string;
      class_id: string;
      subject_id: string;
      label: string;
    }
  ) {
    setUsers((prev) =>
      prev.map((item) =>
        item.id === teacherId
          ? {
              ...item,
              teacher_assignments: [
                ...item.teacher_assignments.filter(
                  (a) => a.id !== assignment.id
                ),
                assignment,
              ],
            }
          : item
      )
    );
    setToast({
      type: "success",
      message: `تم إسناد "${assignment.label}" للمدرس بنجاح`,
    });
    router.refresh();
  }

  function handleTeacherRemoved(teacherId: string, assignmentId: string) {
    setUsers((prev) =>
      prev.map((item) =>
        item.id === teacherId
          ? {
              ...item,
              teacher_assignments: item.teacher_assignments.filter(
                (a) => a.id !== assignmentId
              ),
            }
          : item
      )
    );
    setToast({
      type: "success",
      message: "تمت إزالة المادة من المدرس بنجاح",
    });
    router.refresh();
  }

  async function handleToggleSuspension(user: AdminUserRow) {
    if (user.id === currentAdminId || user.role === "super_admin") {
      return;
    }

    const nextSuspended = !user.is_suspended;
    setTogglingUserId(user.id);

    try {
      const result = await toggleUserSuspensionAction(user.id, nextSuspended);
      if (!result.ok) {
        setToast({ type: "error", message: result.error });
        return;
      }

      setUsers((prev) =>
        prev.map((item) =>
          item.id === user.id ? { ...item, is_suspended: nextSuspended } : item
        )
      );
      setToast({
        type: "success",
        message: nextSuspended
          ? `تم إيقاف حساب "${user.full_name}"`
          : `تم إعادة تفعيل حساب "${user.full_name}"`,
      });
      router.refresh();
    } finally {
      setTogglingUserId(null);
    }
  }

  function handleUserDeleted(userId: string, fullName: string) {
    setUsers((prev) => prev.filter((item) => item.id !== userId));
    setToast({
      type: "success",
      message: `تم حذف حساب "${fullName}" نهائياً`,
    });
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {!suspensionColumnAvailable && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-900 shadow-sm">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <div className="space-y-1">
            <p>
              تحديثات قاعدة البيانات الخاصة بـ{" "}
              <code dir="ltr" className="rounded bg-amber-100 px-1.5 py-0.5">
                is_suspended / super_admin / audit_logs
              </code>{" "}
              لم يتم تطبيقها بعد في Supabase.
            </p>
            <p className="font-normal text-amber-800">
              لتفعيل الإيقاف المؤقت والسوبر أدمن وسجل التدقيق، قم بتشغيل الملف{" "}
              <code dir="ltr" className="rounded bg-amber-100 px-1.5 py-0.5">
                supabase/migrations/20261129000009_super_admin_payments_audit.sql
              </code>{" "}
              في Supabase SQL Editor.
            </p>
          </div>
        </div>
      )}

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
            إدارة الحسابات والصلاحيات وإيقاف/تفعيل الحسابات وتعيين الفصول والمواد
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isCallerAdminOrSuper && (
            <Link
              href="/admin/audit-logs"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
            >
              <FileClock className="h-4 w-4 text-[#1D4ED8]" />
              <span>سجل التدقيق</span>
            </Link>
          )}

          <button
            type="button"
            onClick={() => setIsCreateOpen(true)}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1E40AF]"
          >
            <UserPlus className="h-4 w-4" />
            <span>إضافة مستخدم جديد</span>
          </button>
        </div>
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
          <table className="w-full min-w-[980px] text-right text-sm">
            <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-bold text-slate-500">
              <tr>
                <th className="px-4 py-3.5">المستخدم</th>
                <th className="px-4 py-3.5">الدور والحالة</th>
                <th className="px-4 py-3.5">الصلاحيات</th>
                <th className="px-4 py-3.5 text-left">الإجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] bg-white">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-12 text-center">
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
                  const isSelf = user.id === currentAdminId;
                  const isTargetSuperAdmin = user.role === "super_admin";
                  const isSuspended = Boolean(user.is_suspended);
                  const roleCfg = ROLE_BADGE_CONFIG[user.role];

                  return (
                    <tr
                      key={user.id}
                      className={`transition hover:bg-[#F8FAFC]/80 ${
                        isSuspended ? "bg-rose-50/30" : ""
                      }`}
                    >
                      <td className="px-4 py-3.5">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-bold text-slate-900">
                              {user.full_name}
                            </p>
                            {isSelf && (
                              <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-500">
                                حسابك
                              </span>
                            )}
                            {isSuspended && (
                              <span className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                                <Ban className="h-3 w-3" />
                                <span>Suspended • موقوف</span>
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
                          {user.phone && (
                            <p
                              dir="ltr"
                              className="text-right font-mono text-[11px] text-slate-400"
                            >
                              {user.phone}
                            </p>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="space-y-1.5">
                          <span
                            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-0.5 text-xs font-bold ${roleCfg.className}`}
                          >
                            {user.role === "super_admin" && (
                              <Crown className="h-3.5 w-3.5" />
                            )}
                            {user.role === "admin" && (
                              <ShieldCheck className="h-3.5 w-3.5" />
                            )}
                            <span>{roleCfg.label}</span>
                          </span>

                          {user.role === "student" && (
                            <p className="text-xs text-slate-600">
                              {user.class_label ? (
                                <span className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                                  <GraduationCap className="h-3 w-3" />
                                  <span dir="ltr">{user.class_label}</span>
                                </span>
                              ) : (
                                <span className="text-[11px] text-rose-500">
                                  غير مسكن بفصل
                                </span>
                              )}
                            </p>
                          )}

                          {user.role === "teacher" && (
                            <div className="flex flex-wrap gap-1">
                              {user.teacher_assignments.length === 0 ? (
                                <span className="text-[11px] text-slate-400">
                                  لا توجد مواد مسندة
                                </span>
                              ) : (
                                user.teacher_assignments.map((a) => (
                                  <span
                                    key={a.id}
                                    className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700"
                                  >
                                    <BookOpen className="h-3 w-3" />
                                    <span dir="ltr">{a.label}</span>
                                  </span>
                                ))
                              )}
                            </div>
                          )}

                          {user.role === "parent" && (
                            <div className="flex flex-wrap gap-1">
                              {user.linked_student_names.length === 0 ? (
                                <span className="text-[11px] text-slate-400">
                                  لا يوجد أبناء مرتبطون
                                </span>
                              ) : (
                                user.linked_student_names.map((name) => (
                                  <span
                                    key={name}
                                    className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800"
                                  >
                                    {name}
                                  </span>
                                ))
                              )}
                            </div>
                          )}
                        </div>
                      </td>

                      <td className="max-w-xs px-4 py-3.5">
                        {user.permissions.length === 0 ? (
                          <span className="text-xs text-slate-400">
                            بدون صلاحيات إدارية
                          </span>
                        ) : (
                          <div className="flex flex-wrap gap-1">
                            {user.permissions.map((perm) => (
                              <span
                                key={perm}
                                className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-semibold text-slate-700"
                              >
                                <Shield className="h-3 w-3 text-[#1D4ED8]" />
                                <span>{PERMISSION_LABELS[perm]}</span>
                              </span>
                            ))}
                          </div>
                        )}
                      </td>

                      <td className="px-4 py-3.5 text-left">
                        <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                          {user.role === "teacher" && (
                            <button
                              type="button"
                              onClick={() => setTeacherAssignUserId(user.id)}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
                            >
                              <BookOpen className="h-3.5 w-3.5" />
                              <span>توزيع الفصول والمواد</span>
                            </button>
                          )}

                          {(user.role === "student" ||
                            user.role === "parent") && (
                            <button
                              type="button"
                              onClick={() => setRelationsUser(user)}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50/70 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
                            >
                              <GraduationCap className="h-3.5 w-3.5" />
                              <span>
                                {user.role === "student"
                                  ? "تعديل الفصل"
                                  : "ربط الأبناء"}
                              </span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => setEditingUser(user)}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-[#1D4ED8]"
                          >
                            <SlidersHorizontal className="h-3.5 w-3.5" />
                            <span>تعديل الصلاحيات</span>
                          </button>

                          {isCallerAdminOrSuper && (
                            <button
                              type="button"
                              onClick={() => handleToggleSuspension(user)}
                              disabled={
                                isSelf ||
                                isTargetSuperAdmin ||
                                togglingUserId === user.id
                              }
                              title={
                                isSelf
                                  ? "لا يمكن إيقاف حسابك الحالي"
                                  : isTargetSuperAdmin
                                    ? "لا يمكن إيقاف حساب سوبر أدمن"
                                    : isSuspended
                                      ? "إعادة تفعيل الحساب"
                                      : "إيقاف الحساب مؤقتاً"
                              }
                              className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-40 ${
                                isSuspended
                                  ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                                  : "border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100"
                              }`}
                            >
                              {togglingUserId === user.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : isSuspended ? (
                                <UserCheck className="h-3.5 w-3.5" />
                              ) : (
                                <Ban className="h-3.5 w-3.5" />
                              )}
                              <span>{isSuspended ? "تفعيل" : "إيقاف"}</span>
                            </button>
                          )}

                          {isCallerSuperAdmin && (
                            <button
                              type="button"
                              onClick={() => setDeletingUser(user)}
                              disabled={isSelf || isTargetSuperAdmin}
                              title={
                                isSelf
                                  ? "لا يمكن حذف حسابك الحالي"
                                  : isTargetSuperAdmin
                                    ? "لا يمكن حذف حساب سوبر أدمن"
                                    : "حذف المستخدم نهائياً"
                              }
                              className="inline-flex items-center gap-1 rounded-xl border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-semibold text-rose-600 transition hover:border-rose-200 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>حذف نهائي</span>
                            </button>
                          )}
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
        currentUserRole={currentUserRole}
        classOptions={classOptions}
        studentOptions={studentOptions}
        onClose={() => setIsCreateOpen(false)}
        onUserCreated={handleUserCreated}
      />

      <EditPermissionsModal
        user={editingUser}
        onClose={() => setEditingUser(null)}
        onPermissionsUpdated={handlePermissionsUpdated}
      />

      <EditUserRelationsModal
        user={relationsUser}
        classOptions={classOptions}
        studentOptions={studentOptions}
        onClose={() => setRelationsUser(null)}
        onStudentClassUpdated={handleStudentClassUpdated}
        onParentStudentsUpdated={handleParentStudentsUpdated}
      />

      <TeacherAssignmentsModal
        teacher={teacherAssignUser}
        classOptions={classOptions}
        subjectOptions={subjectOptions}
        onClose={() => setTeacherAssignUserId(null)}
        onAssigned={handleTeacherAssigned}
        onRemoved={handleTeacherRemoved}
      />

      {isCallerSuperAdmin && (
        <DeleteUserModal
          user={deletingUser}
          onClose={() => setDeletingUser(null)}
          onUserDeleted={handleUserDeleted}
        />
      )}
    </div>
  );
}
