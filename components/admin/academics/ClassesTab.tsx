"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { createClass } from "@/app/admin/academics/actions";
import type {
  AcademicYearItem,
  ClassItem,
  FeedbackMessage,
  GradeItem,
} from "@/lib/admin/academics-types";

interface ClassesTabProps {
  classes: ClassItem[];
  grades: GradeItem[];
  years: AcademicYearItem[];
  onNotify: (msg: FeedbackMessage) => void;
  onSuccessRefresh: () => void;
  onRequestDelete: (item: { id: string; label: string }) => void;
}

export function ClassesTab({
  classes,
  grades,
  years,
  onNotify,
  onSuccessRefresh,
  onRequestDelete,
}: ClassesTabProps) {
  const [name, setName] = useState("");
  const [gradeId, setGradeId] = useState(grades[0]?.id ?? "");
  const [academicYearId, setAcademicYearId] = useState(
    years.find((y) => y.is_active)?.id ?? years[0]?.id ?? ""
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!gradeId || !grades.some((g) => g.id === gradeId)) {
      setGradeId(grades[0]?.id ?? "");
    }
  }, [grades, gradeId]);

  useEffect(() => {
    if (!academicYearId || !years.some((y) => y.id === academicYearId)) {
      setAcademicYearId(years.find((y) => y.is_active)?.id ?? years[0]?.id ?? "");
    }
  }, [years, academicYearId]);

  async function handleAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    try {
      const result = await createClass({
        name,
        grade_id: gradeId,
        academic_year_id: academicYearId,
      });
      if (!result.ok) {
        onNotify({ type: "error", message: result.error });
        return;
      }
      setName("");
      onNotify({ type: "success", message: "تمت إضافة الفصل الدراسي بنجاح" });
      onSuccessRefresh();
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-5">
      <form
        onSubmit={handleAdd}
        className="grid gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:grid-cols-4 sm:items-end"
      >
        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-slate-700">
            اسم الفصل
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="مثال: 1/أ"
            className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 text-sm text-slate-900 outline-none focus:border-[#1D4ED8]"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-slate-700">
            الصف الدراسي
          </label>
          <select
            required
            value={gradeId}
            onChange={(e) => setGradeId(e.target.value)}
            className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm text-slate-900 outline-none focus:border-[#1D4ED8]"
          >
            <option value="">اختر الصف...</option>
            {grades.map((grade) => (
              <option key={grade.id} value={grade.id}>
                {grade.name}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-slate-700">
            السنة الدراسية
          </label>
          <select
            required
            value={academicYearId}
            onChange={(e) => setAcademicYearId(e.target.value)}
            className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm text-slate-900 outline-none focus:border-[#1D4ED8]"
          >
            <option value="">اختر السنة...</option>
            {years.map((year) => (
              <option key={year.id} value={year.id}>
                {year.name}
              </option>
            ))}
          </select>
        </div>

        <button
          type="submit"
          disabled={isSubmitting || grades.length === 0 || years.length === 0}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1E40AF] disabled:opacity-60"
        >
          {isSubmitting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Plus className="h-4 w-4" />
          )}
          <span>إضافة فصل</span>
        </button>
      </form>

      {(grades.length === 0 || years.length === 0) && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-800">
          لإضافة فصل دراسي، يجب إضافة سنة دراسية وصف دراسي واحد على الأقل أولاً.
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-[#E2E8F0]">
        <table className="w-full min-w-[580px] text-right text-sm">
          <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-bold text-slate-500">
            <tr>
              <th className="px-4 py-3">اسم الفصل</th>
              <th className="px-4 py-3">الصف الدراسي</th>
              <th className="px-4 py-3">السنة الدراسية</th>
              <th className="px-4 py-3 text-left">الإجراءات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0] bg-white">
            {classes.length === 0 ? (
              <tr>
                <td
                  colSpan={4}
                  className="px-4 py-8 text-center text-sm text-slate-500"
                >
                  لا توجد فصول دراسية مسجلة بعد.
                </td>
              </tr>
            ) : (
              classes.map((cls) => (
                <tr key={cls.id} className="hover:bg-[#F8FAFC]/70">
                  <td className="px-4 py-3 font-bold text-slate-900">
                    {cls.name}
                  </td>
                  <td className="px-4 py-3 text-slate-700">{cls.grade_name}</td>
                  <td className="px-4 py-3 text-slate-600">
                    {cls.academic_year_name}
                  </td>
                  <td className="px-4 py-3 text-left">
                    <button
                      type="button"
                      onClick={() =>
                        onRequestDelete({
                          id: cls.id,
                          label: `${cls.name} (${cls.grade_name})`,
                        })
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
