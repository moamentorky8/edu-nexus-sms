"use client";

import { useEffect, useState } from "react";
import { AlertCircle, Loader2, Trash2, X } from "lucide-react";
import {
  deleteUserAction,
  type AdminUserRow,
} from "@/app/admin/users/actions";
import { ROLE_LABELS_AR } from "@/lib/auth/roles";

interface DeleteUserModalProps {
  user: AdminUserRow | null;
  onClose: () => void;
  onUserDeleted: (userId: string, fullName: string) => void;
}

export function DeleteUserModal({
  user,
  onClose,
  onUserDeleted,
}: DeleteUserModalProps) {
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    setErrorMessage(null);
  }, [user]);

  if (!user) {
    return null;
  }

  async function handleConfirmDelete() {
    if (!user) {
      return;
    }

    setErrorMessage(null);
    setIsDeleting(true);

    try {
      const result = await deleteUserAction(user.id);
      if (!result.ok) {
        setErrorMessage(result.error);
        return;
      }

      onUserDeleted(result.data.userId, user.full_name);
      onClose();
    } catch {
      setErrorMessage("حدث خطأ غير متوقع، يرجى المحاولة لاحقاً");
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-user-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-md rounded-2xl border border-[#E2E8F0] bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
              <Trash2 className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="delete-user-title"
                className="text-base font-bold text-slate-900"
              >
                تأكيد حذف المستخدم
              </h2>
              <p className="text-xs text-slate-500">
                سيتم حذف الحساب نهائياً من النظام
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            aria-label="إغلاق النافذة"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-6">
          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{errorMessage}</span>
            </div>
          )}

          <p className="text-sm leading-relaxed text-slate-600">
            هل أنت متأكد من حذف حساب{" "}
            <span className="font-bold text-slate-900">{user.full_name}</span> (
            {ROLE_LABELS_AR[user.role]})؟ لا يمكن التراجع عن هذا الإجراء.
          </p>

          <div className="flex items-center justify-end gap-3 border-t border-[#E2E8F0] pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={isDeleting}
              className="rounded-xl border border-[#E2E8F0] bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              إلغاء
            </button>
            <button
              type="button"
              onClick={handleConfirmDelete}
              disabled={isDeleting}
              className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isDeleting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>جاري الحذف...</span>
                </>
              ) : (
                <span>حذف المستخدم</span>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
