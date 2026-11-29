"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CalendarCheck,
  CheckCircle2,
  Loader2,
  Save,
} from "lucide-react";
import { saveAttendanceAction } from "@/app/teacher/attendance/actions";
import { ClassSubjectSelect } from "@/components/teacher/ClassSubjectSelect";
import type {
  StudentOption,
  TeacherClassSubjectOption,
} from "@/lib/teacher/queries";
import type { AttendanceStatus } from "@/types/database";

export interface AttendanceRecordRow {
  id: string;
  student_id: string | null;
  class_subject_id: string | null;
  date: string;
  session_number: number;
  status: AttendanceStatus;
  note: string | null;
}

interface AttendanceClientProps {
  classSubjects: TeacherClassSubjectOption[];
  students: StudentOption[];
  recentAttendance: AttendanceRecordRow[];
  todayDate: string;
}

const STATUS_LABELS: Record<AttendanceStatus, string> = {
  present: "حاضر",
  absent: "غائب",
  late: "متأخر",
};

const STATUS_BADGE_CLASSES: Record<AttendanceStatus, string> = {
  present: "bg-emerald-50 text-emerald-700 border-emerald-200",
  absent: "bg-rose-50 text-rose-700 border-rose-200",
  late: "bg-amber-50 text-amber-700 border-amber-200",
};

export function AttendanceClient({
  classSubjects,
  students,
  recentAttendance,
  todayDate,
}: AttendanceClientProps) {
  const router = useRouter();
  const [selectedClassSubjectId, setSelectedClassSubjectId] = useState(
    classSubjects[0]?.id ?? ""
  );
  const [date, setDate] = useState(todayDate);
  const [sessionNumber, setSessionNumber] = useState(1);
  const [statusByStudent, setStatusByStudent] = useState<
    Record<string, AttendanceStatus>
  >({});
  const [noteByStudent, setNoteByStudent] = useState<Record<string, string>>(
    {}
  );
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

  const filteredRecentAttendance = useMemo(
    () =>
      recentAttendance.filter(
        (row) => row.class_subject_id === selectedClassSubjectId
      ),
    [recentAttendance, selectedClassSubjectId]
  );

  const studentNameMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of students) {
      map.set(s.id, s.fullName);
    }
    return map;
  }, [students]);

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
      const records = classStudents.map((student) => ({
        student_id: student.id,
        status: statusByStudent[student.id] ?? "present",
        note: noteByStudent[student.id] ?? null,
      }));

      const result = await saveAttendanceAction({
        class_subject_id: selectedClassSubjectId,
        date,
        session_number: sessionNumber,
        records,
      });

      if (!result.ok) {
        setFeedback({ type: "error", message: result.error });
        return;
      }

      setFeedback({
        type: "success",
        message: "تم حفظ سجل الحضور والغياب بنجاح",
      });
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
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-[#1D4ED8]">
            <CalendarCheck className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">تسجيل الغياب</h2>
            <p className="text-sm text-slate-500">
              رصد الحضور والغياب لطلاب الفصل المختار فقط حسب المادة والحصة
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
        <>
          <form
            onSubmit={handleSubmit}
            className="space-y-5 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm"
          >
            {selectedClassSubject && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-lg bg-blue-50 px-3 py-1 text-xs font-bold text-[#1D4ED8]">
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
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="block text-sm font-semibold text-slate-700">
                  التاريخ
                </label>
                <input
                  type="date"
                  dir="ltr"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="h-11 w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 text-left text-sm text-slate-900 outline-none focus:border-[#1D4ED8]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-sm font-semibold text-slate-700">
                  رقم الحصة
                </label>
                <select
                  value={sessionNumber}
                  onChange={(e) => setSessionNumber(Number(e.target.value))}
                  className="h-11 w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 text-sm font-medium text-slate-900 outline-none focus:border-[#1D4ED8]"
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((num) => (
                    <option key={num} value={num}>
                      الحصة {num}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {classStudents.length === 0 ? (
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-6 text-center text-sm text-slate-500">
                لا يوجد طلاب مسجلون في هذا الفصل حالياً.
              </div>
            ) : (
              <>
                <div className="overflow-x-auto rounded-xl border border-[#E2E8F0]">
                  <table className="w-full min-w-[600px] text-right text-sm">
                    <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-bold text-slate-500">
                      <tr>
                        <th className="px-4 py-3">اسم الطالب</th>
                        <th className="px-4 py-3">الحالة</th>
                        <th className="px-4 py-3">ملاحظة</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0]">
                      {classStudents.map((student) => {
                        const status = statusByStudent[student.id] ?? "present";
                        return (
                          <tr key={student.id}>
                            <td className="px-4 py-3 font-semibold text-slate-900">
                              {student.fullName}
                            </td>
                            <td className="px-4 py-3">
                              <div className="inline-flex gap-1.5">
                                {(
                                  [
                                    "present",
                                    "absent",
                                    "late",
                                  ] as AttendanceStatus[]
                                ).map((option) => (
                                  <button
                                    key={option}
                                    type="button"
                                    onClick={() =>
                                      setStatusByStudent((prev) => ({
                                        ...prev,
                                        [student.id]: option,
                                      }))
                                    }
                                    className={`rounded-lg border px-3 py-1 text-xs font-bold transition ${
                                      status === option
                                        ? STATUS_BADGE_CLASSES[option]
                                        : "border-[#E2E8F0] bg-white text-slate-500 hover:bg-slate-50"
                                    }`}
                                  >
                                    {STATUS_LABELS[option]}
                                  </button>
                                ))}
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <input
                                type="text"
                                value={noteByStudent[student.id] ?? ""}
                                onChange={(e) =>
                                  setNoteByStudent((prev) => ({
                                    ...prev,
                                    [student.id]: e.target.value,
                                  }))
                                }
                                placeholder="ملاحظة اختيارية..."
                                className="h-9 w-full rounded-lg border border-[#E2E8F0] px-3 text-xs outline-none focus:border-[#1D4ED8]"
                              />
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
                    <span>حفظ الغياب</span>
                  </button>
                </div>
              </>
            )}
          </form>

          {filteredRecentAttendance.length > 0 && (
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
              <h3 className="mb-4 text-base font-bold text-slate-900">
                سجلات الحضور — {selectedClassSubject?.label}
              </h3>
              <div className="overflow-x-auto rounded-xl border border-[#E2E8F0]">
                <table className="w-full min-w-[540px] text-right text-sm">
                  <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-bold text-slate-500">
                    <tr>
                      <th className="px-4 py-3">الطالب</th>
                      <th className="px-4 py-3">التاريخ / الحصة</th>
                      <th className="px-4 py-3">الحالة</th>
                      <th className="px-4 py-3">ملاحظة</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {filteredRecentAttendance.map((row) => (
                      <tr key={row.id}>
                        <td className="px-4 py-3 font-semibold text-slate-900">
                          {(row.student_id &&
                            studentNameMap.get(row.student_id)) ??
                            "طالب"}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600">
                          {row.date} • الحصة {row.session_number}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex rounded-lg border px-2.5 py-0.5 text-xs font-bold ${STATUS_BADGE_CLASSES[row.status]}`}
                          >
                            {STATUS_LABELS[row.status]}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-500">
                          {row.note || "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
