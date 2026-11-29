"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { assignTeacherToClassSubject } from "@/app/admin/academics/actions";
import { StageFilterPills } from "@/components/admin/academics/StageFilterPills";
import type {
  ClassItem,
  ClassSubjectItem,
  FeedbackMessage,
  SubjectItem,
  TeacherOption,
} from "@/lib/admin/academics-types";
import {
  getGradeStage,
  groupItemsByStage,
  type StageFilterKey,
} from "@/lib/utils/academics";

interface ClassSubjectsTabProps {
  classSubjects: ClassSubjectItem[];
  classes: ClassItem[];
  subjects: SubjectItem[];
  teachers: TeacherOption[];
  onNotify: (msg: FeedbackMessage) => void;
  onSuccessRefresh: () => void;
  onRequestDelete: (item: { id: string; label: string }) => void;
  onNavigateGradeSubjects: () => void;
}

export function ClassSubjectsTab({
  classSubjects,
  classes,
  subjects,
  teachers,
  onNotify,
  onSuccessRefresh,
  onRequestDelete,
  onNavigateGradeSubjects,
}: ClassSubjectsTabProps) {
  const [stageFilter, setStageFilter] = useState<StageFilterKey>("all");
  const [classId, setClassId] = useState(classes[0]?.id ?? "");
  const [subjectId, setSubjectId] = useState(() => {
    const firstClass = classes[0];
    if (!firstClass?.grade_id) return "";
    return (
      subjects.find((s) => s.grade_ids.includes(firstClass.grade_id!))?.id ?? ""
    );
  });
  const [teacherId, setTeacherId] = useState(teachers[0]?.id ?? "");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const stageCounts = useMemo(() => {
    const counts: Record<StageFilterKey, number> = {
      all: classSubjects.length,
      primary: 0,
      prep: 0,
      secondary: 0,
    };
    for (const item of classSubjects) {
      const stage = getGradeStage(item.grade_name);
      if (stage !== "other") counts[stage] += 1;
    }
    return counts;
  }, [classSubjects]);

  const filteredClassesForForm = useMemo(() => {
    if (stageFilter === "all") return classes;
    return classes.filter((c) => getGradeStage(c.grade_name) === stageFilter);
  }, [classes, stageFilter]);

  const classGroups = useMemo(
    () => groupItemsByStage(filteredClassesForForm, (c) => c.grade_name),
    [filteredClassesForForm]
  );

  const selectedClass = useMemo(
    () => filteredClassesForForm.find((c) => c.id === classId) ?? null,
    [filteredClassesForForm, classId]
  );

  const filteredSubjects = useMemo(() => {
    if (!selectedClass?.grade_id) {
      return [];
    }
    return subjects.filter((s) =>
      s.grade_ids.includes(selectedClass.grade_id!)
    );
  }, [subjects, selectedClass]);

  const filteredAssignments = useMemo(() => {
    if (stageFilter === "all") return classSubjects;
    return classSubjects.filter(
      (item) => getGradeStage(item.grade_name) === stageFilter
    );
  }, [classSubjects, stageFilter]);

  useEffect(() => {
    if (!classId || !filteredClassesForForm.some((c) => c.id === classId)) {
      setClassId(filteredClassesForForm[0]?.id ?? "");
    }
  }, [filteredClassesForForm, classId]);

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
    const nextClass = filteredClassesForForm.find((c) => c.id === nextClassId);
    if (!nextClass?.grade_id) {
      setSubjectId("");
      return;
    }
    const matchingSubject = subjects.find((s) =>
      s.grade_ids.includes(nextClass.grade_id!)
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
      <StageFilterPills
        value={stageFilter}
        onChange={setStageFilter}
        counts={stageCounts}
      />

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
            {classGroups.map((group) => (
              <optgroup key={group.stageKey} label={group.stageLabel}>
                {group.items.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.grade_name} — {cls.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-slate-700">
            المادة الدراسية (المرتبطة بالصف)
          </label>
          <select
            required
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            disabled={filteredSubjects.length === 0}
            className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm text-slate-900 outline-none focus:border-[#1D4ED8] disabled:bg-slate-100"
          >
            {filteredSubjects.length === 0 ? (
              <option value="">لا توجد مواد مربوطة بهذا الصف</option>
            ) : (
              filteredSubjects.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.code ? `[${subject.code}] ` : ""}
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

      {selectedClass && filteredSubjects.length === 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-800">
          <span>
            لم يتم ربط أي مواد بالصف ({selectedClass.grade_name}) بعد. اربط
            المواد بالصف أولاً من تبويب مواد الصفوف.
          </span>
          <button
            type="button"
            onClick={onNavigateGradeSubjects}
            className="rounded-lg bg-amber-600 px-3 py-1 text-white transition hover:bg-amber-700"
          >
            انتقل إلى مواد الصفوف
          </button>
        </div>
      )}

      {(classes.length === 0 ||
        subjects.length === 0 ||
        teachers.length === 0) && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-800">
          لتوزيع المدرسين، تأكد من وجود فصل دراسي ومادة مربوطة بالصف وحساب مدرس
          واحد على الأقل.
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-[#E2E8F0]">
        <table className="w-full min-w-[640px] text-right text-sm">
          <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-bold text-slate-500">
            <tr>
              <th className="px-4 py-3">الفصل والصف</th>
              <th className="px-4 py-3">المادة الدراسية</th>
              <th className="px-4 py-3">التقييم</th>
              <th className="px-4 py-3">المدرس المسؤول</th>
              <th className="px-4 py-3 text-left">الإجراءات</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0] bg-white">
            {filteredAssignments.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-8 text-center text-sm text-slate-500"
                >
                  لا توجد توزيعات للمدرسين مطابقة لهذا الفلتر.
                </td>
              </tr>
            ) : (
              filteredAssignments.map((item) => (
                <tr key={item.id} className="hover:bg-[#F8FAFC]/70">
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        dir="ltr"
                        className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-900"
                      >
                        {item.class_name}
                      </span>
                      <span
                        dir="ltr"
                        className="rounded-md bg-blue-50 px-2 py-0.5 text-xs font-semibold text-[#1D4ED8]"
                      >
                        {item.grade_name}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      {item.subject_code && (
                        <span
                          dir="ltr"
                          className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-0.5 font-mono text-[11px] font-bold text-slate-700"
                        >
                          {item.subject_code}
                        </span>
                      )}
                      <span dir="ltr" className="font-semibold text-slate-900">
                        {item.subject_name}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-lg px-2 py-0.5 text-xs font-semibold ${
                        item.is_graded
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {item.is_graded ? "Graded" : "Non-Graded"}
                    </span>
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
