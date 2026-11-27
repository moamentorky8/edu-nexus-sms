"use client";

import { useState, type FormEvent } from "react";
import { Loader2, Plus, Power, Trash2 } from "lucide-react";
import {
  createAcademicYear,
  toggleAcademicYear,
} from "@/app/admin/academics/actions";
import type {
  AcademicYearItem,
  FeedbackMessage,
} from "@/lib/admin/academics-types";

interface AcademicYearsTabProps {
  years: AcademicYearItem[];
  onNotify: (msg: FeedbackMessage) => void;
  onSuccessRefresh: () => void;
  onRequestDelete: (item: { id: string; label: string }) => void;
}

export function AcademicYearsTab({
  years,
  onNotify,
  onSuccessRefresh,
  onRequestDelete,
}: AcademicYearsTabProps) {
  const [name, setName] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  async function handleAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    try {
      const result = await createAcademicYear({ name, is_active: isActive });
      if (!result.ok) {
        onNotify({ type: "error", message: result.error });
        return;
      }
      setName("");
      setIsActive(true);
      onNotify({ type: "success", message: "تمت إضافة السنة الدراسية بنجاح" });
      onSuccessRefresh();
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleToggle(year: AcademicYearItem) {
    setTogglingId(year.id);
    try {
      const result = await toggleAcademicYear(year.id, !year.is_active);
      if (!result.ok) {
        onNotify({ type: "error", message: result.error });
        return;
      }
      onNotify({
        type: "success",
        message: !year.is_active
          ? "تم تفعيل السنة الدراسية"
          : "تم تعطيل السنة الدراسية",
      });
      onSuccessRefresh();
    } finally {
      setTogglingId(null);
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
            اسم السنة الدراسية
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="مثال: 2026 - 2027"
            className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 text-sm text-slate-900 outline-none focus:border-[#1D4ED8]"
          />
        </div>

        <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-3.5 text-xs font-semibold text-slate-700">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-[#1D4ED8] focus:ring-[#1D4ED8]"
          />
          <span>سنة نشطة</span>
        </label>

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
          <span>إضافة سنة</span>
        </button>
      </form>

      <div className="overflow-x-auto rounded-xl border border-[#E2E8F0]">
        <table className="w-full min-w-[520px] text-right text-sm">
          <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-bold text-slate-500">
            <tr>
              <th className="px-4 py-3">السنة الدراسية</th>
              <th className="px-4 py-3">الحالة</th>
              <th className="px-4 py-3 text-left">الإجراءات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0] bg-white">
            {years.length === 0 ? (
              <tr>
                <td
                  colSpan={3}
                  className="px-4 py-8 text-center text-sm text-slate-500"
                >
                  لا توجد سنين دراسية مسجلة بعد.
                </td>
              </tr>
            ) : (
              years.map((year) => (
                <tr key={year.id} className="hover:bg-[#F8FAFC]/70">
                  <td className="px-4 py-3 font-bold text-slate-900">
                    {year.name}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-lg border px-2.5 py-0.5 text-xs font-bold ${
                        year.is_active
                          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                          : "border-slate-200 bg-slate-100 text-slate-600"
                      }`}
                    >
                      {year.is_active ? "نشط" : "غير نشط"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-left">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleToggle(year)}
                        disabled={togglingId === year.id}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-[#1D4ED8] disabled:opacity-50"
                      >
                        {togglingId === year.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Power className="h-3.5 w-3.5" />
                        )}
                        <span>{year.is_active ? "تعطيل" : "تفعيل"}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          onRequestDelete({ id: year.id, label: year.name })
                        }
                        className="inline-flex items-center gap-1 rounded-xl border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-semibold text-rose-600 transition hover:border-rose-200 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>حذف</span>
                      </button>
                    </div>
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
