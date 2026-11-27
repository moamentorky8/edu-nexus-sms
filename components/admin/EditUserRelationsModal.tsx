"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { AlertCircle, GraduationCap, Loader2, Search, Users, X } from "lucide-react";
import {
  updateParentStudentsAction,
  updateStudentClassAction,
  type AdminUserRow,
  type ClassSelectOption,
  type StudentSelectOption,
} from "@/app/admin/users/actions";

interface EditUserRelationsModalProps {
  user: AdminUserRow | null;
  classOptions: ClassSelectOption[];
  studentOptions: StudentSelectOption[];
  onClose: () => void;
  onStudentClassUpdated: (
    studentId: string,
    classId: string,
    classLabel: string
  ) => void;
  onParentStudentsUpdated: (
    parentId: string,
    studentIds: string[],
    studentNames: string[]
  ) => void;
}

export function EditUserRelationsModal({
  user,
  classOptions,
  studentOptions,
  onClose,
  onStudentClassUpdated,
  onParentStudentsUpdated,
}: EditUserRelationsModalProps) {
  const [classId, setClassId] = useState("");
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [studentSearch, setStudentSearch] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    setErrorMessage(null);
    setStudentSearch("");
    setClassId(user.class_id ?? classOptions[0]?.id ?? "");
    setSelectedStudentIds(user.linked_student_ids ?? []);
  }, [user, classOptions]);

  const filteredStudents = useMemo(() => {
    const query = studentSearch.trim().toLowerCase();
    if (!query) return studentOptions;
    return studentOptions.filter((s) =>
      s.full_name.toLowerCase().includes(query)
    );
  }, [studentOptions, studentSearch]);

  if (!user || (user.role !== "student" && user.role !== "parent")) {
    return null;
  }

  function toggleStudent(studentId: string) {
    setSelectedStudentIds((prev) =>
      prev.includes(studentId)
        ? prev.filter((id) => id !== studentId)
        : [...prev, studentId]
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) return;
    setErrorMessage(null);
    setIsSaving(true);

    try {
      if (user.role === "student") {
        const result = await updateStudentClassAction(user.id, classId);
        if (!result.ok) {
          setErrorMessage(result.error);
          return;
        }
        onStudentClassUpdated(
          result.data.studentId,
          result.data.classId,
          result.data.classLabel
        );
        onClose();
        return;
      }

      const result = await updateParentStudentsAction(
        user.id,
        selectedStudentIds
      );
      if (!result.ok) {
        setErrorMessage(result.error);
        return;
      }
      onParentStudentsUpdated(
        result.data.parentId,
        result.data.studentIds,
        result.data.studentNames
      );
      onClose();
    } catch {
      setErrorMessage("حدث خطأ غير متوقع، يرجى المحاولة لاحقاً");
    } finally {
      setIsSaving(false);
    }
  }

  const isStudent = user.role === "student";

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#E2E8F0] bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-[#1D4ED8]">
              {isStudent ? (
                <GraduationCap className="h-5 w-5" />
              ) : (
                <Users className="h-5 w-5" />
              )}
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {isStudent ? "تعديل الفصل الدراسي" : "ربط الأبناء بولي الأمر"}
              </h2>
              <p className="text-xs text-slate-500">{user.full_name}</p>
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

          {isStudent ? (
            <div className="space-y-1.5">
              <label className="block text-sm font-semibold text-slate-700">
                الفصل الدراسي
              </label>
              <select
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
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-slate-700">
                  الأبناء المرتبطون ({selectedStudentIds.length})
                </span>
                <div className="relative w-48">
                  <Search className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={studentSearch}
                    onChange={(e) => setStudentSearch(e.target.value)}
                    placeholder="بحث عن طالب..."
                    className="h-8 w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] pl-3 pr-8 text-xs outline-none focus:border-[#1D4ED8]"
                  />
                </div>
              </div>

              <div className="grid max-h-60 gap-2 overflow-y-auto">
                {filteredStudents.map((student) => {
                  const checked = selectedStudentIds.includes(student.id);
                  return (
                    <label
                      key={student.id}
                      className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm transition ${
                        checked
                          ? "border-blue-200 bg-blue-50/50 font-bold text-slate-900"
                          : "border-[#E2E8F0] bg-white text-slate-700"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleStudent(student.id)}
                        className="h-4 w-4 rounded border-slate-300 text-[#1D4ED8]"
                      />
                      <div>
                        <p className="text-xs font-bold">{student.full_name}</p>
                        {student.class_label && (
                          <p className="text-[11px] font-normal text-slate-500">
                            {student.class_label}
                          </p>
                        )}
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 border-t border-[#E2E8F0] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#E2E8F0] bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center gap-2 rounded-xl bg-[#1D4ED8] px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1E40AF] disabled:opacity-60"
            >
              {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>حفظ التعديلات</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
