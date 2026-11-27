"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { assignTeacherToClassSubject } from "@/app/admin/academics/actions";
import type {
  ClassItem,
  ClassSubjectItem,
  FeedbackMessage,
  SubjectItem,
  TeacherOption,
} from "@/lib/admin/academics-types";

interface ClassSubjectsTabProps {
  classSubjects: ClassSubjectItem[];
  classes: ClassItem[];
  subjects: SubjectItem[];
  teachers: TeacherOption[];
  onNotify: (msg: FeedbackMessage) => void;
  onSuccessRefresh: () => void;
  onRequestDelete: (item: { id: string; label: string }) => void;
}

export function ClassSubjectsTab({
  classSubjects,
  classes,
  subjects,
  teachers,
  onNotify,
  onSuccessRefresh,
  onRequestDelete,
}: ClassSubjectsTabProps) {
  const [classId, setClassId] = useState(classes[0]?.id ?? "");
  const [subjectId, setSubjectId] = useState(() => {
    const firstClass = classes[0];
    if (!firstClass?.grade_id) return "";
    return subjects.find((s) => s.grade_id === firstClass.grade_id)?.id ?? "";
  });
  const [teacherId, setTeacherId] = useState(teachers[0]?.id ?? "");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedClass = useMemo(
    () => classes.find((c) => c.id === classId) ?? null,
    [classes, classId]
  );

  const filteredSubjects = useMemo(() => {
    if (!selectedClass?.grade_id) {
      return [];
    }
    return subjects.filter((s) => s.grade_id === selectedClass.grade_id);
  }, [subjects, selectedClass]);

  useEffect(() => {
    if (!classId || !classes.some((c) => c.id === classId)) {
      setClassId(classes[0]?.id ?? "");
    }
  }, [classes, classId]);

  useEffect(() => {
    if (!subjectId || !filteredSubjects.some((s) => s.id === subjectId)) {
      setSubjectId(filteredSubjects[0]?.id ?? "");
    }
  }, [filteredSubjects, subjectId]);

  useEffect(() => {
    if (!teacherId || !teachers.some((t) => t.id === teacherId)) {
      setTeacherId(teachers[0]?.id ?? "");
    }
  }, [teachers, teacherId]);

  function handleClassChange(nextClassId: string) {
    setClassId(nextClassId);
    const nextClass = classes.find((c) => c.id === nextClassId);
    if (!nextClass?.grade_id) {
      setSubjectId("");
      return;
    }
    const matchingSubject = subjects.find(
      (s) => s.grade_id === nextClass.grade_id
    );
    setSubjectId(matchingSubject?.id ?? "");
  }

  async function handleAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    try {
      const result = await assignTeacherToClassSubject({
        class_id: classId,
        subject_id: subjectId,
        teacher_id: teacherId,
      });
      if (!result.ok) {
        onNotify({ type: "error", message: result.error });
        return;
      }
      onNotify({ type: "success", message: "تم توزيع المدرس على المادة بنجاح" });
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
            الفصل
          </label>
          <select
            required
            value={classId}
            onChange={(e) => handleClassChange(e.target.value)}
            className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm text-slate-900 outline-none focus:border-[#1D4ED8]"
          >
            <option value="">اختر الفصل...</option>
            {classes.map((cls) => (
              <option key={cls.id} value={cls.id}>
                {cls.name} — {cls.grade_name}
              </option>
            ))}
          </select>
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
            className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm text-slate-900 outline-none focus:border-[#1D4ED8] disabled:bg-slate-100"
          >
            {filteredSubjects.length === 0 ? (
              <option value="">لا توجد مواد لهذا الصف</option>
            ) : (
              filteredSubjects.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.name}
                </option>
              ))
            )}
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-slate-700">
            المدرس
          </label>
          <select
            required
            value={teacherId}
            onChange={(e) => setTeacherId(e.target.value)}
            className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm text-slate-900 outline-none focus:border-[#1D4ED8]"
          >
            <option value="">اختر المدرس...</option>
            {teachers.map((teacher) => (
              <option key={teacher.id} value={teacher.id}>
                {teacher.full_name}
              </option>
            ))}
          </select>
        </div>

        <button
          type="submit"
          disabled={
            isSubmitting ||
            !classId ||
            !subjectId ||
            !teacherId ||
            filteredSubjects.length === 0
          }
          className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1E40AF] disabled:opacity-60"
        >
          {isSubmitting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Plus className="h-4 w-4" />
          )}
          <span>تعيين المدرس</span>
        </button>
      </form>

      {(classes.length === 0 ||
        subjects.length === 0 ||
        teachers.length === 0) && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-800">
          لتوزيع المدرسين، تأكد من وجود فصل دراسي ومادة لنفس الصف وحساب مدرس واحد
          على الأقل.
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-[#E2E8F0]">
        <table className="w-full min-w-[600px] text-right text-sm">
          <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-bold text-slate-500">
            <tr>
              <th className="px-4 py-3">الفصل (الصف)</th>
              <th className="px-4 py-3">المادة الدراسية</th>
              <th className="px-4 py-3">المدرس المسؤول</th>
              <th className="px-4 py-3 text-left">الإجراءات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0] bg-white">
            {classSubjects.length === 0 ? (
              <tr>
                <td
                  colSpan={4}
                  className="px-4 py-8 text-center text-sm text-slate-500"
                >
                  لا توجد توزيعات للمدرسين مسجلة بعد.
                </td>
              </tr>
            ) : (
              classSubjects.map((item) => (
                <tr key={item.id} className="hover:bg-[#F8FAFC]/70">
                  <td className="px-4 py-3 font-bold text-slate-900">
                    {item.class_name}{" "}
                    <span className="text-xs font-medium text-slate-500">
                      ({item.grade_name})
                    </span>
                  </td>
                  <td className="px-4 py-3 font-semibold text-[#1D4ED8]">
                    {item.subject_name}
                  </td>
                  <td className="px-4 py-3 text-slate-700">
                    {item.teacher_name}
                  </td>
                  <td className="px-4 py-3 text-left">
                    <button
                      type="button"
                      onClick={() =>
                        onRequestDelete({
                          id: item.id,
                          label: `${item.subject_name} — ${item.class_name}`,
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
