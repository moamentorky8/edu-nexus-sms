"use client";

import { useState, type FormEvent } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { createGrade } from "@/app/admin/academics/actions";
import type { FeedbackMessage, GradeItem } from "@/lib/admin/academics-types";

interface GradesTabProps {
  grades: GradeItem[];
  onNotify: (msg: FeedbackMessage) => void;
  onSuccessRefresh: () => void;
  onRequestDelete: (item: { id: string; label: string }) => void;
}

export function GradesTab({
  grades,
  onNotify,
  onSuccessRefresh,
  onRequestDelete,
}: GradesTabProps) {
  const [name, setName] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    try {
      const result = await createGrade({ name });
      if (!result.ok) {
        onNotify({ type: "error", message: result.error });
        return;
      }
      setName("");
      onNotify({ type: "success", message: "تمت إضافة الصف الدراسي بنجاح" });
      onSuccessRefresh();
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-5">
      <form
        onSubmit={handleAdd}
        className="flex flex-col gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:flex-row sm:items-end"
      >
        <div className="flex-1 space-y-1.5">
          <label className="block text-xs font-bold text-slate-700">
            اسم الصف الدراسي
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="مثال: الصف الأول الإعدادي"
            className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 text-sm text-slate-900 outline-none focus:border-[#1D4ED8]"
          />
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1E40AF] disabled:opacity-60"
        >
          {isSubmitting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Plus className="h-4 w-4" />
          )}
          <span>إضافة صف</span>
        </button>
      </form>

      <div className="overflow-x-auto rounded-xl border border-[#E2E8F0]">
        <table className="w-full min-w-[420px] text-right text-sm">
          <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-bold text-slate-500">
            <tr>
              <th className="px-4 py-3">الصف الدراسي</th>
              <th className="px-4 py-3 text-left">الإجراءات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0] bg-white">
            {grades.length === 0 ? (
              <tr>
                <td
                  colSpan={2}
                  className="px-4 py-8 text-center text-sm text-slate-500"
                >
                  لا توجد صفوف دراسية مسجلة بعد.
                </td>
              </tr>
            ) : (
              grades.map((grade) => (
                <tr key={grade.id} className="hover:bg-[#F8FAFC]/70">
                  <td className="px-4 py-3 font-bold text-slate-900">
                    {grade.name}
                  </td>
                  <td className="px-4 py-3 text-left">
                    <button
                      type="button"
                      onClick={() =>
                        onRequestDelete({ id: grade.id, label: grade.name })
                      }
                      className="inline-flex items-center gap-1 rounded-xl border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-semibold text-rose-600 transition hover:border-rose-200 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>حذف</span>
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
