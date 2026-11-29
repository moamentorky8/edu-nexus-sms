"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { AlertCircle, BookOpen, Loader2, Plus, Trash2, X } from "lucide-react";
import {
  assignTeacherClassSubjectAction,
  removeTeacherClassSubjectAction,
  type AdminUserRow,
  type ClassSelectOption,
  type SubjectSelectOption,
} from "@/app/admin/users/actions";
import { GroupedClassSelect } from "@/components/shared/GroupedClassSelect";

interface TeacherAssignmentsModalProps {
  teacher: AdminUserRow | null;
  classOptions: ClassSelectOption[];
  subjectOptions: SubjectSelectOption[];
  onClose: () => void;
  onAssigned: (
    teacherId: string,
    assignment: {
      id: string;
      class_id: string;
      subject_id: string;
      label: string;
    }
  ) => void;
  onRemoved: (teacherId: string, assignmentId: string) => void;
}

export function TeacherAssignmentsModal({
  teacher,
  classOptions,
  subjectOptions,
  onClose,
  onAssigned,
  onRemoved,
}: TeacherAssignmentsModalProps) {
  const [classId, setClassId] = useState(classOptions[0]?.id ?? "");
  const [subjectId, setSubjectId] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);

  const selectedClass = useMemo(
    () => classOptions.find((c) => c.id === classId) ?? null,
    [classOptions, classId]
  );

  const filteredSubjects = useMemo(() => {
    if (!selectedClass?.grade_id) return [];
    const targetGradeId = selectedClass.grade_id;
    return subjectOptions.filter((s) =>
      s.assigned_grade_ids.includes(targetGradeId)
    );
  }, [subjectOptions, selectedClass]);

  useEffect(() => {
    if (teacher) {
      setErrorMessage(null);
      const defaultClass = classOptions[0];
      setClassId(defaultClass?.id ?? "");
      if (defaultClass?.grade_id) {
        const targetGradeId = defaultClass.grade_id;
        const firstSubject = subjectOptions.find((s) =>
          s.assigned_grade_ids.includes(targetGradeId)
        );
        setSubjectId(firstSubject?.id ?? "");
      } else {
        setSubjectId("");
      }
    }
  }, [teacher, classOptions, subjectOptions]);

  if (!teacher) {
    return null;
  }

  function handleClassChange(nextClassId: string) {
    setClassId(nextClassId);
    const cls = classOptions.find((c) => c.id === nextClassId);
    if (!cls?.grade_id) {
      setSubjectId("");
      return;
    }
    const targetGradeId = cls.grade_id;
    const matching = subjectOptions.find((s) =>
      s.assigned_grade_ids.includes(targetGradeId)
    );
    setSubjectId(matching?.id ?? "");
  }

  async function handleAssign(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!teacher) return;
    setErrorMessage(null);
    setIsAdding(true);

    try {
      const result = await assignTeacherClassSubjectAction({
        teacherId: teacher.id,
        classId,
        subjectId,
      });

      if (!result.ok) {
        setErrorMessage(result.error);
        return;
      }

      onAssigned(teacher.id, result.data);
    } catch {
      setErrorMessage("حدث خطأ غير متوقع، يرجى المحاولة لاحقاً");
    } finally {
      setIsAdding(false);
    }
  }

  async function handleRemove(assignmentId: string) {
    if (!teacher) return;
    setErrorMessage(null);
    setRemovingId(assignmentId);

    try {
      const result = await removeTeacherClassSubjectAction(
        assignmentId,
        teacher.id
      );

      if (!result.ok) {
        setErrorMessage(result.error);
        return;
      }

      onRemoved(teacher.id, result.data.id);
    } finally {
      setRemovingId(null);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
    >
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#E2E8F0] bg-white shadow-xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#E2E8F0] bg-white px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                توزيع الفصول والمواد
              </h2>
              <p className="text-xs text-slate-500">
                المدرس: {teacher.full_name}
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

        <div className="space-y-5 p-6">
          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form
            onSubmit={handleAssign}
            className="grid gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:grid-cols-3 sm:items-end"
          >
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700">
                الفصل
              </label>
              <GroupedClassSelect
                required
                value={classId}
                onChange={handleClassChange}
                classOptions={classOptions}
                placeholder="اختر الفصل..."
                showYear={false}
                className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-xs font-medium text-slate-900 outline-none focus:border-[#1D4ED8]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700">
                المادة الدراسية
              </label>
              <select
                required
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                disabled={filteredSubjects.length === 0}
                className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-xs font-medium text-slate-900 outline-none focus:border-[#1D4ED8] disabled:bg-slate-100"
              >
                {filteredSubjects.length === 0 ? (
                  <option value="">لا توجد مواد مربوطة بهذا الصف</option>
                ) : (
                  filteredSubjects.map((sub) => (
                    <option key={sub.id} value={sub.id}>
                      {sub.code ? `[${sub.code}] ` : ""}
                      {sub.name}
                    </option>
                  ))
                )}
              </select>
            </div>

            <button
              type="submit"
              disabled={isAdding || !classId || !subjectId}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#1D4ED8] px-4 text-xs font-semibold text-white shadow-sm transition hover:bg-[#1E40AF] disabled:opacity-60"
            >
              {isAdding ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              <span>تعيين للمدرس</span>
            </button>
          </form>

          <div className="space-y-2.5">
            <p className="text-xs font-bold text-slate-600">
              الفصول والمواد المسندة ({teacher.teacher_assignments.length})
            </p>

            {teacher.teacher_assignments.length === 0 ? (
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-5 text-center text-xs text-slate-500">
                لم يتم إسناد أي فصول أو مواد لهذا المدرس بعد.
              </div>
            ) : (
              <div className="space-y-2">
                {teacher.teacher_assignments.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between rounded-xl border border-[#E2E8F0] bg-white px-4 py-3"
                  >
                    <span className="text-sm font-semibold text-slate-800">
                      {item.label}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemove(item.id)}
                      disabled={removingId === item.id}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
                    >
                      {removingId === item.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5" />
                      )}
                      <span>إزالة</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
