"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  NotebookPen,
  Save,
} from "lucide-react";
import { saveStudentGradesAction } from "@/app/teacher/grades/actions";
import { ClassSubjectSelect } from "@/components/teacher/ClassSubjectSelect";
import type {
  StudentOption,
  TeacherClassSubjectOption,
} from "@/lib/teacher/queries";

export interface StudentGradeRow {
  id: string;
  student_id: string | null;
  class_subject_id: string | null;
  coursework: number | null;
  midterm: number | null;
  final_exam: number | null;
}

interface GradesClientProps {
  classSubjects: TeacherClassSubjectOption[];
  students: StudentOption[];
  existingGrades: StudentGradeRow[];
}

export function GradesClient({
  classSubjects,
  students,
  existingGrades,
}: GradesClientProps) {
  const router = useRouter();
  const [selectedClassSubjectId, setSelectedClassSubjectId] = useState(
    classSubjects[0]?.id ?? ""
  );
  const [edits, setEdits] = useState<
    Record<
      string,
      { coursework?: number; midterm?: number; final_exam?: number }
    >
  >({});
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const selectedClassSubject = useMemo(
    () => classSubjects.find((cs) => cs.id === selectedClassSubjectId) ?? null,
    [classSubjects, selectedClassSubjectId]
  );

  const classStudents = useMemo(() => {
    if (!selectedClassSubject) {
      return [];
    }
    return students.filter((s) => s.classId === selectedClassSubject.classId);
  }, [students, selectedClassSubject]);

  const savedGradeMap = useMemo(() => {
    const map = new Map<string, StudentGradeRow>();
    for (const row of existingGrades) {
      if (row.student_id && row.class_subject_id) {
        map.set(`${row.class_subject_id}:${row.student_id}`, row);
      }
    }
    return map;
  }, [existingGrades]);

  function getValues(studentId: string) {
    const saved = savedGradeMap.get(`${selectedClassSubjectId}:${studentId}`);
    const draft = edits[`${selectedClassSubjectId}:${studentId}`];
    return {
      coursework: draft?.coursework ?? saved?.coursework ?? 0,
      midterm: draft?.midterm ?? saved?.midterm ?? 0,
      final_exam: draft?.final_exam ?? saved?.final_exam ?? 0,
    };
  }

  function updateField(
    studentId: string,
    field: "coursework" | "midterm" | "final_exam",
    value: number
  ) {
    const key = `${selectedClassSubjectId}:${studentId}`;
    setEdits((prev) => ({
      ...prev,
      [key]: {
        ...prev[key],
        [field]: Number.isNaN(value) ? 0 : value,
      },
    }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback(null);

    if (!selectedClassSubjectId || classStudents.length === 0) {
      setFeedback({
        type: "error",
        message: "يرجى اختيار فصل ومادة تحتوي على طلاب مسجلين",
      });
      return;
    }

    setIsSaving(true);
    try {
      const records = classStudents.map((student) => {
        const vals = getValues(student.id);
        return {
          student_id: student.id,
          coursework: vals.coursework,
          midterm: vals.midterm,
          final_exam: vals.final_exam,
        };
      });

      const result = await saveStudentGradesAction({
        class_subject_id: selectedClassSubjectId,
        records,
      });

      if (!result.ok) {
        setFeedback({ type: "error", message: result.error });
        return;
      }

      setFeedback({ type: "success", message: "تم حفظ الدرجات بنجاح" });
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        message: "حدث خطأ غير متوقع، يرجى المحاولة لاحقاً",
      });
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-4 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
            <NotebookPen className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">رصد الدرجات</h2>
            <p className="text-sm text-slate-500">
              تسجيل وتحديث درجات طلاب الفصل والمادة المختارة فقط
            </p>
          </div>
        </div>

        <div className="w-full sm:w-80">
          <label className="mb-1.5 block text-xs font-bold text-slate-600">
            اختر الفصل والمادة
          </label>
          <ClassSubjectSelect
            value={selectedClassSubjectId}
            onChange={setSelectedClassSubjectId}
            classSubjects={classSubjects}
          />
        </div>
      </div>

      {feedback && (
        <div
          role="alert"
          className={`flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-sm font-semibold ${
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
          ) : (
            <AlertCircle className="h-5 w-5 shrink-0 text-rose-600" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {classSubjects.length === 0 ? (
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center text-sm text-slate-500 shadow-sm">
          لم يتم إسناد أي فصول أو مواد دراسية لحسابك بعد. يرجى مراجعة الإدارة.
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm"
        >
          {selectedClassSubject && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-lg bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
                  {selectedClassSubject.label}
                </span>
                <span
                  className={`rounded-lg border px-2.5 py-1 text-xs font-bold ${
                    selectedClassSubject.isGraded
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                      : "border-slate-200 bg-slate-100 text-slate-600"
                  }`}
                >
                  {selectedClassSubject.isGraded
                    ? "Graded • مضافة للمجموع"
                    : "Non-Graded • غير مضافة للمجموع"}
                </span>
              </div>
              <span className="text-xs font-medium text-slate-500">
                عدد الطلاب: {classStudents.length}
              </span>
            </div>
          )}

          {classStudents.length === 0 ? (
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-6 text-center text-sm text-slate-500">
              لا يوجد طلاب مسجلون في هذا الفصل حالياً.
            </div>
          ) : (
            <>
              <div className="overflow-x-auto rounded-xl border border-[#E2E8F0]">
                <table className="w-full min-w-[640px] text-right text-sm">
                  <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-bold text-slate-500">
                    <tr>
                      <th className="px-4 py-3">اسم الطالب</th>
                      <th className="px-4 py-3">أعمال السنة</th>
                      <th className="px-4 py-3">منتصف العام</th>
                      <th className="px-4 py-3">الامتحان النهائي</th>
                      <th className="px-4 py-3">المجموع</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {classStudents.map((student) => {
                      const vals = getValues(student.id);
                      const total =
                        vals.coursework + vals.midterm + vals.final_exam;
                      return (
                        <tr key={student.id}>
                          <td className="px-4 py-3 font-semibold text-slate-900">
                            {student.fullName}
                          </td>
                          <td className="px-4 py-3">
                            <input
                              type="number"
                              dir="ltr"
                              min={0}
                              max={1000}
                              value={vals.coursework}
                              onChange={(e) =>
                                updateField(
                                  student.id,
                                  "coursework",
                                  Number(e.target.value)
                                )
                              }
                              className="h-9 w-24 rounded-lg border border-[#E2E8F0] px-2.5 text-left text-sm outline-none focus:border-[#1D4ED8]"
                            />
                          </td>
                          <td className="px-4 py-3">
                            <input
                              type="number"
                              dir="ltr"
                              min={0}
                              max={1000}
                              value={vals.midterm}
                              onChange={(e) =>
                                updateField(
                                  student.id,
                                  "midterm",
                                  Number(e.target.value)
                                )
                              }
                              className="h-9 w-24 rounded-lg border border-[#E2E8F0] px-2.5 text-left text-sm outline-none focus:border-[#1D4ED8]"
                            />
                          </td>
                          <td className="px-4 py-3">
                            <input
                              type="number"
                              dir="ltr"
                              min={0}
                              max={1000}
                              value={vals.final_exam}
                              onChange={(e) =>
                                updateField(
                                  student.id,
                                  "final_exam",
                                  Number(e.target.value)
                                )
                              }
                              className="h-9 w-24 rounded-lg border border-[#E2E8F0] px-2.5 text-left text-sm outline-none focus:border-[#1D4ED8]"
                            />
                          </td>
                          <td className="px-4 py-3 font-bold text-[#1D4ED8]">
                            {total}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={isSaving}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#1D4ED8] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1E40AF] disabled:opacity-60"
                >
                  {isSaving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  <span>حفظ الدرجات</span>
                </button>
              </div>
            </>
          )}
        </form>
      )}
    </div>
  );
}
