"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { AlertCircle, BookOpen, Loader2, Save, X } from "lucide-react";
import { createSubject, updateSubject } from "@/app/admin/academics/actions";
import type {
  GradeItem,
  SubjectItem,
  SubjectStage,
  SubjectTrack,
} from "@/lib/admin/academics-types";
import {
  SUBJECT_STAGE_OPTIONS,
  SUBJECT_TRACK_OPTIONS,
  doesSubjectMatchGradeStage,
} from "@/lib/utils/academics";

interface SubjectFormModalProps {
  isOpen: boolean;
  editingSubject: SubjectItem | null;
  grades: GradeItem[];
  onClose: () => void;
  onSaved: (mode: "create" | "edit") => void;
}

export function SubjectFormModal({
  isOpen,
  editingSubject,
  grades,
  onClose,
  onSaved,
}: SubjectFormModalProps) {
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [stage, setStage] = useState<SubjectStage>("All");
  const [track, setTrack] = useState<SubjectTrack>("General");
  const [isGraded, setIsGraded] = useState(true);
  const [selectedGradeIds, setSelectedGradeIds] = useState<string[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isEditMode = editingSubject !== null;

  useEffect(() => {
    if (!isOpen) return;
    setErrorMessage(null);
    if (editingSubject) {
      setCode(editingSubject.code);
      setName(editingSubject.name);
      setStage(editingSubject.stage);
      setTrack(editingSubject.track);
      setIsGraded(editingSubject.is_graded);
      setSelectedGradeIds(editingSubject.grade_ids);
    } else {
      setCode("");
      setName("");
      setStage("All");
      setTrack("General");
      setIsGraded(true);
      setSelectedGradeIds([]);
    }
  }, [isOpen, editingSubject]);

  const matchingGrades = useMemo(
    () => grades.filter((g) => doesSubjectMatchGradeStage(stage, g.name)),
    [grades, stage]
  );

  if (!isOpen) return null;

  function toggleGradeId(gradeId: string) {
    setSelectedGradeIds((prev) =>
      prev.includes(gradeId)
        ? prev.filter((id) => id !== gradeId)
        : [...prev, gradeId]
    );
  }

  function handleSelectMatchingGrades() {
    setSelectedGradeIds(matchingGrades.map((g) => g.id));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const result = editingSubject
        ? await updateSubject({
            id: editingSubject.id,
            code,
            name,
            stage,
            track,
            is_graded: isGraded,
          })
        : await createSubject({
            code,
            name,
            stage,
            track,
            is_graded: isGraded,
            grade_ids: selectedGradeIds,
          });

      if (!result.ok) {
        setErrorMessage(result.error);
        return;
      }

      onSaved(editingSubject ? "edit" : "create");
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
    >
      <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#E2E8F0] bg-white shadow-xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#E2E8F0] bg-white px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-[#1D4ED8]">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                {isEditMode ? "تعديل المادة الدراسية" : "إضافة مادة دراسية جديدة"}
              </h3>
              <p className="text-xs text-slate-500">
                أدخل كود المادة، الاسم، المرحلة، المسار، وحالة الاحتساب في المجموع
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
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
              <label className="block text-xs font-bold text-slate-700">
                كود المادة (Code)
              </label>
              <input
                type="text"
                dir="ltr"
                required
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="مثال: MTH-P"
                className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 text-left font-mono text-sm font-bold text-slate-900 outline-none focus:border-[#1D4ED8] focus:bg-white"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700">
                اسم المادة الدراسية
              </label>
              <input
                type="text"
                dir="ltr"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Pure Mathematics"
                className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 text-left text-sm text-slate-900 outline-none focus:border-[#1D4ED8] focus:bg-white"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700">
                المرحلة الدراسية (Stage)
              </label>
              <select
                value={stage}
                onChange={(e) => setStage(e.target.value as SubjectStage)}
                className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-sm text-slate-900 outline-none focus:border-[#1D4ED8] focus:bg-white"
              >
                {SUBJECT_STAGE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700">
                المسار / التخصص (Track)
              </label>
              <select
                value={track}
                onChange={(e) => setTrack(e.target.value as SubjectTrack)}
                className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-sm text-slate-900 outline-none focus:border-[#1D4ED8] focus:bg-white"
              >
                {SUBJECT_TRACK_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
            <div>
              <p className="text-sm font-bold text-slate-900">
                مادة مضافة للمجموع (Graded)
              </p>
              <p className="text-xs text-slate-500">
                حدد هذا الخيار إذا كانت المادة تدخل في تقييم الدرجات والمجموع النهائي
              </p>
            </div>
            <input
              type="checkbox"
              checked={isGraded}
              onChange={(e) => setIsGraded(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-[#1D4ED8] focus:ring-[#1D4ED8]"
            />
          </label>

          {!isEditMode && grades.length > 0 && (
            <div className="space-y-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold text-slate-700">
                  ربط المادة بصفوف دراسية (اختياري)
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSelectMatchingGrades}
                    className="rounded-lg bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-[#1D4ED8] transition hover:bg-blue-100"
                  >
                    تحديد صفوف المرحلة
                  </button>
                  {selectedGradeIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedGradeIds([])}
                      className="rounded-lg bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-100"
                    >
                      إلغاء الكل
                    </button>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {grades.map((grade) => {
                  const checked = selectedGradeIds.includes(grade.id);
                  return (
                    <button
                      key={grade.id}
                      type="button"
                      dir="ltr"
                      onClick={() => toggleGradeId(grade.id)}
                      className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                        checked
                          ? "border-[#1D4ED8] bg-[#1D4ED8] text-white"
                          : "border-[#E2E8F0] bg-white text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      {grade.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 border-t border-[#E2E8F0] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 rounded-xl bg-[#1D4ED8] px-5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#1E40AF] disabled:opacity-60"
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              <span>{isEditMode ? "حفظ التعديلات" : "إضافة المادة"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
