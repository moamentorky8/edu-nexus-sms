"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { createSubject } from "@/app/admin/academics/actions";
import type {
  FeedbackMessage,
  GradeItem,
  SubjectItem,
} from "@/lib/admin/academics-types";

interface SubjectsTabProps {
  subjects: SubjectItem[];
  grades: GradeItem[];
  onNotify: (msg: FeedbackMessage) => void;
  onSuccessRefresh: () => void;
  onRequestDelete: (item: { id: string; label: string }) => void;
}

export function SubjectsTab({
  subjects,
  grades,
  onNotify,
  onSuccessRefresh,
  onRequestDelete,
}: SubjectsTabProps) {
  const [name, setName] = useState("");
  const [gradeId, setGradeId] = useState(grades[0]?.id ?? "");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!gradeId || !grades.some((g) => g.id === gradeId)) {
      setGradeId(grades[0]?.id ?? "");
    }
  }, [grades, gradeId]);

  async function handleAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    try {
      const result = await createSubject({ name, grade_id: gradeId });
      if (!result.ok) {
        onNotify({ type: "error", message: result.error });
        return;
      }
      setName("");
      onNotify({ type: "success", message: "تمت إضافة المادة الدراسية بنجاح" });
      onSuccessRefresh();
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-5">
      <form
        onSubmit={handleAdd}
        className="grid gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:grid-cols-3 sm:items-end"
      >
        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-slate-700">
            اسم المادة الدراسية
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="مثال: الرياضيات"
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

        <button
          type="submit"
          disabled={isSubmitting || grades.length === 0}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1E40AF] disabled:opacity-60"
        >
          {isSubmitting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Plus className="h-4 w-4" />
          )}
          <span>إضافة مادة</span>
        </button>
      </form>

      {grades.length === 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-800">
          لإضافة مادة دراسية، يجب إضافة صف دراسي واحد على الأقل أولاً.
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-[#E2E8F0]">
        <table className="w-full min-w-[480px] text-right text-sm">
          <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-bold text-slate-500">
            <tr>
              <th className="px-4 py-3">المادة الدراسية</th>
              <th className="px-4 py-3">الصف الدراسي</th>
              <th className="px-4 py-3 text-left">الإجراءات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0] bg-white">
            {subjects.length === 0 ? (
              <tr>
                <td
                  colSpan={3}
                  className="px-4 py-8 text-center text-sm text-slate-500"
                >
                  لا توجد مواد دراسية مسجلة بعد.
                </td>
              </tr>
            ) : (
              subjects.map((subject) => (
                <tr key={subject.id} className="hover:bg-[#F8FAFC]/70">
                  <td className="px-4 py-3 font-bold text-slate-900">
                    {subject.name}
                  </td>
                  <td className="px-4 py-3 text-slate-700">
                    {subject.grade_name}
                  </td>
                  <td className="px-4 py-3 text-left">
                    <button
                      type="button"
                      onClick={() =>
                        onRequestDelete({
                          id: subject.id,
                          label: `${subject.name} (${subject.grade_name})`,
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
