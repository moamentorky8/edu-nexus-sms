"use client";

import { useEffect, useState, type FormEvent } from "react";
import { AlertCircle, Loader2, Shield, X } from "lucide-react";
import {
  updateUserPermissionsAction,
  type AdminUserRow,
} from "@/app/admin/users/actions";
import { ROLE_LABELS_AR } from "@/lib/auth/roles";
import {
  DEFAULT_ROLE_PERMISSIONS,
  PERMISSION_KEYS,
  SYSTEM_PERMISSIONS,
  type PermissionKey,
} from "@/lib/security/permissions";

interface EditPermissionsModalProps {
  user: AdminUserRow | null;
  onClose: () => void;
  onPermissionsUpdated: (
    userId: string,
    permissions: PermissionKey[]
  ) => void;
}

export function EditPermissionsModal({
  user,
  onClose,
  onPermissionsUpdated,
}: EditPermissionsModalProps) {
  const [permissions, setPermissions] = useState<PermissionKey[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      setPermissions(user.permissions);
      setErrorMessage(null);
    }
  }, [user]);

  if (!user) {
    return null;
  }

  function togglePermission(key: PermissionKey) {
    setPermissions((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) {
      return;
    }

    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const result = await updateUserPermissionsAction(user.id, permissions);

      if (!result.ok) {
        setErrorMessage(result.error);
        return;
      }

      onPermissionsUpdated(result.data.userId, result.data.permissions);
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
      aria-labelledby="edit-permissions-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
    >
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#E2E8F0] bg-white shadow-xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#E2E8F0] bg-white px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-[#1D4ED8]">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="edit-permissions-title"
                className="text-base font-bold text-slate-900"
              >
                تعديل الصلاحيات
              </h2>
              <p className="text-xs text-slate-500">
                {user.full_name} • {ROLE_LABELS_AR[user.role]}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق النافذة"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6">
          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2.5">
            <span className="text-xs font-semibold text-slate-600">
              المحدد: {permissions.length} من {SYSTEM_PERMISSIONS.length}
            </span>
            <div className="flex items-center gap-3 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setPermissions([...PERMISSION_KEYS])}
                className="text-[#1D4ED8] hover:text-[#1E40AF]"
              >
                تحديد الكل
              </button>
              <span className="text-slate-300">|</span>
              <button
                type="button"
                onClick={() =>
                  setPermissions([...DEFAULT_ROLE_PERMISSIONS[user.role]])
                }
                className="text-slate-600 hover:text-slate-900"
              >
                افتراضي الدور
              </button>
              <span className="text-slate-300">|</span>
              <button
                type="button"
                onClick={() => setPermissions([])}
                className="text-rose-600 hover:text-rose-700"
              >
                إلغاء الكل
              </button>
            </div>
          </div>

          <div className="space-y-2.5">
            {SYSTEM_PERMISSIONS.map((perm) => {
              const enabled = permissions.includes(perm.key);
              return (
                <div
                  key={perm.key}
                  onClick={() => togglePermission(perm.key)}
                  className={`flex cursor-pointer items-center justify-between rounded-xl border px-4 py-3 transition ${
                    enabled
                      ? "border-blue-200 bg-blue-50/50"
                      : "border-[#E2E8F0] bg-white hover:bg-[#F8FAFC]"
                  }`}
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {perm.label}
                    </p>
                    <p
                      dir="ltr"
                      className="text-right font-mono text-[11px] text-slate-400"
                    >
                      {perm.key}
                    </p>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={enabled}
                    aria-label={perm.label}
                    onClick={(e) => {
                      e.stopPropagation();
                      togglePermission(perm.key);
                    }}
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
                      enabled ? "bg-[#1D4ED8]" : "bg-slate-300"
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                        enabled ? "-translate-x-6" : "-translate-x-1"
                      }`}
                    />
                  </button>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-[#E2E8F0] pt-4">
            <button
              type="button"
              onClick={onClose}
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
                  <span>جاري الحفظ...</span>
                </>
              ) : (
                <span>حفظ الصلاحيات</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
