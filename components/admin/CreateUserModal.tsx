"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
  AlertCircle,
  Check,
  Eye,
  EyeOff,
  Loader2,
  Search,
  UserPlus,
  X,
} from "lucide-react";
import {
  createUserAction,
  type AdminUserRow,
  type ClassSelectOption,
  type StudentSelectOption,
} from "@/app/admin/users/actions";
import { ROLE_LABELS_AR } from "@/lib/auth/roles";
import {
  DEFAULT_ROLE_PERMISSIONS,
  SYSTEM_PERMISSIONS,
  type PermissionKey,
} from "@/lib/security/permissions";
import { createUserWithPermissionsSchema } from "@/lib/security/validation";
import type { UserRole } from "@/types/database";

interface CreateUserModalProps {
  isOpen: boolean;
  classOptions: ClassSelectOption[];
  studentOptions: StudentSelectOption[];
  onClose: () => void;
  onUserCreated: (user: AdminUserRow) => void;
}

const ROLE_OPTIONS: UserRole[] = ["admin", "teacher", "student", "parent"];

export function CreateUserModal({
  isOpen,
  classOptions,
  studentOptions,
  onClose,
  onUserCreated,
}: CreateUserModalProps) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState<UserRole>("teacher");
  const [classId, setClassId] = useState(classOptions[0]?.id ?? "");
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [studentSearch, setStudentSearch] = useState("");
  const [permissions, setPermissions] = useState<PermissionKey[]>(
    DEFAULT_ROLE_PERMISSIONS.teacher
  );
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const filteredStudents = useMemo(() => {
    const query = studentSearch.trim().toLowerCase();
    if (!query) return studentOptions;
    return studentOptions.filter((s) =>
      s.full_name.toLowerCase().includes(query)
    );
  }, [studentOptions, studentSearch]);

  if (!isOpen) {
    return null;
  }

  function resetForm() {
    setFullName("");
    setEmail("");
    setPassword("");
    setPhone("");
    setRole("teacher");
    setClassId(classOptions[0]?.id ?? "");
    setSelectedStudentIds([]);
    setStudentSearch("");
    setPermissions([...DEFAULT_ROLE_PERMISSIONS.teacher]);
    setShowPassword(false);
    setErrorMessage(null);
  }

  function handleRoleChange(nextRole: UserRole) {
    setRole(nextRole);
    setPermissions([...DEFAULT_ROLE_PERMISSIONS[nextRole]]);
    if (nextRole === "student" && !classId && classOptions[0]) {
      setClassId(classOptions[0].id);
    }
  }

  function togglePermission(key: PermissionKey) {
    setPermissions((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]
    );
  }

  function toggleStudent(studentId: string) {
    setSelectedStudentIds((prev) =>
      prev.includes(studentId)
        ? prev.filter((id) => id !== studentId)
        : [...prev, studentId]
    );
  }

  const passwordChecks = [
    { label: "8 أحرف على الأقل", valid: password.length >= 8 },
    { label: "حرف كبير (A-Z)", valid: /[A-Z]/.test(password) },
    { label: "حرف صغير (a-z)", valid: /[a-z]/.test(password) },
    { label: "رقم (0-9)", valid: /[0-9]/.test(password) },
    { label: "رمز خاص (!@#$)", valid: /[^A-Za-z0-9]/.test(password) },
  ];

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    const parsed = createUserWithPermissionsSchema.safeParse({
      full_name: fullName,
      email,
      password,
      phone: phone.trim() ? phone : null,
      role,
      permissions,
      class_id: role === "student" ? classId || null : null,
      student_ids: role === "parent" ? selectedStudentIds : [],
    });

    if (!parsed.success) {
      setErrorMessage(
        parsed.error.issues[0]?.message ?? "يرجى التحقق من البيانات المدخلة"
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await createUserAction(parsed.data);
      if (!result.ok) {
        setErrorMessage(result.error);
        return;
      }

      onUserCreated(result.data);
      resetForm();
      onClose();
    } catch {
      setErrorMessage("حدث خطأ غير متوقع، يرجى المحاولة لاحقاً");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-user-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#E2E8F0] bg-white shadow-xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#E2E8F0] bg-white px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-[#1D4ED8]">
              <UserPlus className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="create-user-title"
                className="text-base font-bold text-slate-900"
              >
                إضافة مستخدم جديد
              </h2>
              <p className="text-xs text-slate-500">
                إنشاء حساب جديد وتعيين الدور والفصل والصلاحيات مباشرة
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              resetForm();
              onClose();
            }}
            aria-label="إغلاق النافذة"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6" noValidate>
          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="create-full-name"
                className="block text-sm font-semibold text-slate-700"
              >
                الاسم الكامل
              </label>
              <input
                id="create-full-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="أحمد محمد علي"
                className="h-11 w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 text-sm text-slate-900 outline-none transition focus:border-[#1D4ED8] focus:ring-4 focus:ring-blue-700/10"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="create-email"
                className="block text-sm font-semibold text-slate-700"
              >
                البريد الإلكتروني
              </label>
              <input
                id="create-email"
                type="email"
                required
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="user@school.edu"
                className="h-11 w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 text-left text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#1D4ED8] focus:ring-4 focus:ring-blue-700/10"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="create-phone"
                className="block text-sm font-semibold text-slate-700"
              >
                رقم الهاتف{" "}
                <span className="text-xs font-normal text-slate-400">
                  (اختياري)
                </span>
              </label>
              <input
                id="create-phone"
                type="tel"
                dir="ltr"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="01000000000"
                className="h-11 w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 text-left text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#1D4ED8] focus:ring-4 focus:ring-blue-700/10"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="create-role"
                className="block text-sm font-semibold text-slate-700"
              >
                الدور الوظيفي
              </label>
              <select
                id="create-role"
                value={role}
                onChange={(e) => handleRoleChange(e.target.value as UserRole)}
                className="h-11 w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 text-sm font-medium text-slate-900 outline-none transition focus:border-[#1D4ED8] focus:ring-4 focus:ring-blue-700/10"
              >
                {ROLE_OPTIONS.map((roleKey) => (
                  <option key={roleKey} value={roleKey}>
                    {ROLE_LABELS_AR[roleKey]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {role === "student" && (
            <div className="space-y-1.5 rounded-xl border border-indigo-200 bg-indigo-50/40 p-4">
              <label
                htmlFor="create-student-class"
                className="block text-sm font-bold text-slate-800"
              >
                الفصل الدراسي للطالب <span className="text-rose-600">*</span>
              </label>
              {classOptions.length === 0 ? (
                <p className="text-xs text-rose-600">
                  لا توجد فصول دراسية مسجلة، يرجى إضافة فصل أولاً من صفحة الهيكل
                  الدراسي.
                </p>
              ) : (
                <select
                  id="create-student-class"
                  required
                  value={classId}
                  onChange={(e) => setClassId(e.target.value)}
                  className="h-11 w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 text-sm font-medium text-slate-900 outline-none focus:border-[#1D4ED8]"
                >
                  <option value="">اختر الفصل الدراسي...</option>
                  {classOptions.map((cls) => (
                    <option key={cls.id} value={cls.id}>
                      {cls.label}
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}

          {role === "parent" && (
            <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50/40 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-slate-800">
                  ربط الأبناء (الطلاب) ({selectedStudentIds.length})
                </span>
                <div className="relative w-52">
                  <Search className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={studentSearch}
                    onChange={(e) => setStudentSearch(e.target.value)}
                    placeholder="بحث عن طالب..."
                    className="h-8 w-full rounded-lg border border-[#E2E8F0] bg-white pl-3 pr-8 text-xs outline-none focus:border-[#1D4ED8]"
                  />
                </div>
              </div>

              {filteredStudents.length === 0 ? (
                <p className="text-xs text-slate-500">
                  لا يوجد طلاب متاحون للربط حالياً.
                </p>
              ) : (
                <div className="grid max-h-40 gap-2 overflow-y-auto sm:grid-cols-2">
                  {filteredStudents.map((student) => {
                    const checked = selectedStudentIds.includes(student.id);
                    return (
                      <label
                        key={student.id}
                        className={`flex cursor-pointer items-center gap-2.5 rounded-lg border p-2.5 text-xs transition ${
                          checked
                            ? "border-amber-300 bg-white font-bold text-slate-900"
                            : "border-[#E2E8F0] bg-white/70 text-slate-700"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleStudent(student.id)}
                          className="h-4 w-4 rounded border-slate-300 text-[#1D4ED8]"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate">{student.full_name}</p>
                          {student.class_label && (
                            <p className="truncate text-[10px] font-normal text-slate-500">
                              {student.class_label}
                            </p>
                          )}
                        </div>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          <div className="space-y-2">
            <label
              htmlFor="create-password"
              className="block text-sm font-semibold text-slate-700"
            >
              كلمة المرور
            </label>
            <div className="relative">
              <input
                id="create-password"
                type={showPassword ? "text" : "password"}
                required
                dir="ltr"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="h-11 w-full rounded-xl border border-[#E2E8F0] bg-white pl-11 pr-3.5 text-left text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#1D4ED8] focus:ring-4 focus:ring-blue-700/10"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={
                  showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"
                }
                className="absolute left-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              {passwordChecks.map((check) => (
                <span
                  key={check.label}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-medium ${
                    check.valid
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-slate-100 text-slate-500"
                  }`}
                >
                  <Check className="h-3 w-3" />
                  <span>{check.label}</span>
                </span>
              ))}
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-700">
                الصلاحيات ({permissions.length}/{SYSTEM_PERMISSIONS.length})
              </span>
              <button
                type="button"
                onClick={() =>
                  setPermissions([...DEFAULT_ROLE_PERMISSIONS[role]])
                }
                className="text-xs font-semibold text-[#1D4ED8] hover:text-[#1E40AF]"
              >
                استعادة افتراضي الدور
              </button>
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              {SYSTEM_PERMISSIONS.map((perm) => {
                const checked = permissions.includes(perm.key);
                return (
                  <label
                    key={perm.key}
                    className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition ${
                      checked
                        ? "border-blue-200 bg-blue-50/60"
                        : "border-[#E2E8F0] bg-[#F8FAFC] hover:bg-slate-100/70"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => togglePermission(perm.key)}
                      className="h-4 w-4 rounded border-slate-300 text-[#1D4ED8] focus:ring-[#1D4ED8]"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-slate-800">
                        {perm.label}
                      </p>
                      <p
                        dir="ltr"
                        className="text-right font-mono text-[10px] text-slate-400"
                      >
                        {perm.key}
                      </p>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-[#E2E8F0] pt-4">
            <button
              type="button"
              onClick={() => {
                resetForm();
                onClose();
              }}
              className="rounded-xl border border-[#E2E8F0] bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 rounded-xl bg-[#1D4ED8] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1E40AF] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>جاري الإنشاء...</span>
                </>
              ) : (
                <span>إنشاء المستخدم</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
