"use client";

import { useMemo, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  FileUp,
  Loader2,
  Plus,
  Save,
  Trash2,
  Users,
  X,
} from "lucide-react";
import {
  createAssignmentAction,
  deleteAssignmentAction,
  gradeSubmissionAction,
} from "@/app/teacher/assignments/actions";
import type {
  StudentOption,
  TeacherClassSubjectOption,
} from "@/lib/teacher/queries";

export interface AssignmentRow {
  id: string;
  class_subject_id: string | null;
  title: string;
  description: string | null;
  file_url: string | null;
  deadline: string;
  max_score: number | null;
  created_at: string | null;
}

export interface SubmissionRow {
  id: string;
  assignment_id: string | null;
  student_id: string | null;
  student_name: string;
  student_class_id: string | null;
  file_url: string;
  score: number | null;
  feedback: string | null;
  submitted_at: string | null;
}

interface AssignmentsClientProps {
  classSubjects: TeacherClassSubjectOption[];
  assignments: AssignmentRow[];
  submissions: SubmissionRow[];
  students: StudentOption[];
  defaultDeadline: string;
}

export function AssignmentsClient({
  classSubjects,
  assignments,
  submissions,
  students,
  defaultDeadline,
}: AssignmentsClientProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedClassSubjectId, setSelectedClassSubjectId] = useState(
    classSubjects[0]?.id ?? ""
  );
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [deadline, setDeadline] = useState(defaultDeadline);
  const [maxScore, setMaxScore] = useState(10);
  const [fileUrl, setFileUrl] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [viewingAssignment, setViewingAssignment] =
    useState<AssignmentRow | null>(null);
  const [gradeDrafts, setGradeDrafts] = useState<
    Record<string, { score: string; feedback: string }>
  >({});
  const [savingSubmissionId, setSavingSubmissionId] = useState<string | null>(
    null
  );
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const selectedClassSubject = useMemo(
    () => classSubjects.find((cs) => cs.id === selectedClassSubjectId) ?? null,
    [classSubjects, selectedClassSubjectId]
  );

  const filteredAssignments = useMemo(
    () =>
      assignments.filter(
        (item) => item.class_subject_id === selectedClassSubjectId
      ),
    [assignments, selectedClassSubjectId]
  );

  const classStudents = useMemo(() => {
    if (!selectedClassSubject) return [];
    return students.filter((s) => s.classId === selectedClassSubject.classId);
  }, [students, selectedClassSubject]);

  const submissionsByAssignment = useMemo(() => {
    const map = new Map<string, SubmissionRow[]>();
    for (const sub of submissions) {
      if (!sub.assignment_id) continue;
      if (
        selectedClassSubject &&
        sub.student_class_id &&
        sub.student_class_id !== selectedClassSubject.classId
      ) {
        continue;
      }
      const list = map.get(sub.assignment_id) ?? [];
      list.push(sub);
      map.set(sub.assignment_id, list);
    }
    return map;
  }, [submissions, selectedClassSubject]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback(null);

    if (!selectedClassSubjectId) {
      setFeedback({ type: "error", message: "يرجى اختيار الفصل والمادة أولاً" });
      return;
    }

    setIsSaving(true);
    try {
      const formData = new FormData();
      formData.set("class_subject_id", selectedClassSubjectId);
      formData.set("title", title);
      formData.set("description", description.trim());
      formData.set("deadline", deadline);
      formData.set("max_score", String(maxScore));
      formData.set("file_url", fileUrl.trim());
      if (selectedFile) {
        formData.set("file", selectedFile);
      }

      const result = await createAssignmentAction(formData);
      if (!result.ok) {
        setFeedback({ type: "error", message: result.error });
        return;
      }

      setTitle("");
      setDescription("");
      setFileUrl("");
      setSelectedFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      setFeedback({ type: "success", message: "تم إنشاء الأسيمنت بنجاح" });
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

  async function handleDelete(assignmentId: string) {
    setFeedback(null);
    setDeletingId(assignmentId);
    try {
      const result = await deleteAssignmentAction(assignmentId);
      if (!result.ok) {
        setFeedback({ type: "error", message: result.error });
        return;
      }
      setFeedback({ type: "success", message: "تم حذف الأسيمنت بنجاح" });
      router.refresh();
    } finally {
      setDeletingId(null);
    }
  }

  async function handleSaveGrade(sub: SubmissionRow) {
    const draft = gradeDrafts[sub.id];
    const scoreValue = Number(draft?.score ?? sub.score ?? 0);
    const feedbackValue = draft?.feedback ?? sub.feedback ?? "";

    setSavingSubmissionId(sub.id);
    try {
      const result = await gradeSubmissionAction({
        submissionId: sub.id,
        score: scoreValue,
        feedback: feedbackValue.trim() || null,
      });

      if (!result.ok) {
        setFeedback({ type: "error", message: result.error });
        return;
      }

      setFeedback({
        type: "success",
        message: `تم حفظ تقييم الطالب "${sub.student_name}" بنجاح`,
      });
      router.refresh();
    } finally {
      setSavingSubmissionId(null);
    }
  }

  const modalSubmissions = viewingAssignment
    ? (submissionsByAssignment.get(viewingAssignment.id) ?? [])
    : [];

  const submissionByStudentId = useMemo(() => {
    const map = new Map<string, SubmissionRow>();
    for (const sub of modalSubmissions) {
      if (sub.student_id) {
        map.set(sub.student_id, sub);
      }
    }
    return map;
  }, [modalSubmissions]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-4 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
            <ClipboardList className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">الأسيمنتات</h2>
            <p className="text-sm text-slate-500">
              إدارة الواجبات ومتابعة تسليمات طلاب الفصل المختار فقط
            </p>
          </div>
        </div>

        <div className="w-full sm:w-80">
          <label className="mb-1.5 block text-xs font-bold text-slate-600">
            اختر الفصل والمادة
          </label>
          <select
            value={selectedClassSubjectId}
            onChange={(e) => {
              setSelectedClassSubjectId(e.target.value);
              setViewingAssignment(null);
            }}
            className="h-11 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 text-sm font-semibold text-slate-900 outline-none focus:border-[#1D4ED8] focus:bg-white"
          >
            {classSubjects.length === 0 ? (
              <option value="">لا توجد فصول ومواد مسندة لك</option>
            ) : (
              classSubjects.map((cs) => (
                <option key={cs.id} value={cs.id}>
                  {cs.label}
                </option>
              ))
            )}
          </select>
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
            className="space-y-4 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-bold text-slate-900">
                إضافة أسيمنت جديد
              </h3>
              {selectedClassSubject && (
                <span className="rounded-lg bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700">
                  {selectedClassSubject.label}
                </span>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <label className="block text-sm font-semibold text-slate-700">
                  عنوان الأسيمنت
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="مثال: واجب الوحدة الأولى"
                  className="h-11 w-full rounded-xl border border-[#E2E8F0] px-3.5 text-sm outline-none focus:border-[#1D4ED8]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-sm font-semibold text-slate-700">
                  آخر موعد للتسليم
                </label>
                <input
                  type="datetime-local"
                  dir="ltr"
                  required
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  className="h-11 w-full rounded-xl border border-[#E2E8F0] px-3.5 text-left text-sm outline-none focus:border-[#1D4ED8]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-sm font-semibold text-slate-700">
                  الدرجة القصوى
                </label>
                <input
                  type="number"
                  dir="ltr"
                  min={1}
                  max={1000}
                  required
                  value={maxScore}
                  onChange={(e) => setMaxScore(Number(e.target.value))}
                  className="h-11 w-full rounded-xl border border-[#E2E8F0] px-3.5 text-left text-sm outline-none focus:border-[#1D4ED8]"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="block text-sm font-semibold text-slate-700">
                  رفع ملف الأسيمنت (اختياري، حتى 10MB)
                </label>
                <label className="flex h-11 cursor-pointer items-center gap-2.5 rounded-xl border border-dashed border-slate-300 bg-[#F8FAFC] px-3.5 text-xs font-semibold text-slate-600 transition hover:border-[#1D4ED8] hover:text-[#1D4ED8]">
                  <FileUp className="h-4 w-4 shrink-0" />
                  <span className="truncate">
                    {selectedFile
                      ? selectedFile.name
                      : "اختر ملف PDF أو مستند أو صورة..."}
                  </span>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.png,.jpg,.jpeg,.webp,.zip,.txt"
                    onChange={(e) =>
                      setSelectedFile(e.target.files?.[0] ?? null)
                    }
                    className="hidden"
                  />
                </label>
              </div>

              <div className="space-y-1.5">
                <label className="block text-sm font-semibold text-slate-700">
                  أو رابط خارجي للملف (اختياري)
                </label>
                <input
                  type="url"
                  dir="ltr"
                  value={fileUrl}
                  onChange={(e) => setFileUrl(e.target.value)}
                  placeholder="https://..."
                  className="h-11 w-full rounded-xl border border-[#E2E8F0] px-3.5 text-left text-sm outline-none focus:border-[#1D4ED8]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-semibold text-slate-700">
                التعليمات والوصف (اختياري)
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="تفاصيل التسليم أو الأسئلة المطلوبة..."
                className="h-11 w-full rounded-xl border border-[#E2E8F0] px-3.5 text-sm outline-none focus:border-[#1D4ED8]"
              />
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
                  <Plus className="h-4 w-4" />
                )}
                <span>إضافة الأسيمنت</span>
              </button>
            </div>
          </form>

          <div className="space-y-3">
            {filteredAssignments.length === 0 ? (
              <div className="rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center text-sm text-slate-500 shadow-sm">
                لا توجد أسيمنتات مسجلة لهذا الفصل وهذه المادة حالياً.
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {filteredAssignments.map((assignment) => {
                  const subCount =
                    submissionsByAssignment.get(assignment.id)?.length ?? 0;

                  return (
                    <div
                      key={assignment.id}
                      className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm"
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="inline-block rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-indigo-700">
                              {selectedClassSubject?.label}
                            </span>
                            <h4 className="mt-1.5 text-base font-bold text-slate-900">
                              {assignment.title}
                            </h4>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleDelete(assignment.id)}
                            disabled={deletingId === assignment.id}
                            className="rounded-lg p-1.5 text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
                            aria-label="حذف الأسيمنت"
                          >
                            {deletingId === assignment.id ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Trash2 className="h-4 w-4" />
                            )}
                          </button>
                        </div>

                        {assignment.description && (
                          <p className="text-xs leading-relaxed text-slate-600">
                            {assignment.description}
                          </p>
                        )}
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] pt-3 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" />
                          <span>
                            التسليم:{" "}
                            {new Date(assignment.deadline).toLocaleDateString(
                              "ar-EG"
                            )}
                          </span>
                        </span>

                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 font-bold text-slate-700">
                            الدرجة: {assignment.max_score ?? 10}
                          </span>
                          {assignment.file_url && (
                            <a
                              href={assignment.file_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 font-semibold text-[#1D4ED8] hover:underline"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                              <span>المرفق</span>
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => setViewingAssignment(assignment)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-bold text-[#1D4ED8] transition hover:bg-blue-100"
                          >
                            <Users className="h-3.5 w-3.5" />
                            <span>
                              عرض التسليمات ({subCount}/{classStudents.length})
                            </span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}

      {viewingAssignment && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
        >
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#E2E8F0] bg-white shadow-xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#E2E8F0] bg-white px-6 py-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  تسليمات: {viewingAssignment.title}
                </h3>
                <p className="text-xs text-slate-500">
                  {selectedClassSubject?.label} • طلاب الفصل (
                  {classStudents.length})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewingAssignment(null)}
                aria-label="إغلاق"
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6">
              {classStudents.length === 0 ? (
                <p className="text-center text-sm text-slate-500">
                  لا يوجد طلاب مسجلون في هذا الفصل حالياً.
                </p>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-[#E2E8F0]">
                  <table className="w-full min-w-[640px] text-right text-sm">
                    <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-bold text-slate-500">
                      <tr>
                        <th className="px-4 py-3">الطالب</th>
                        <th className="px-4 py-3">ملف التسليم</th>
                        <th className="px-4 py-3">الدرجة</th>
                        <th className="px-4 py-3">ملاحظة</th>
                        <th className="px-4 py-3 text-left">حفظ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E8F0]">
                      {classStudents.map((student) => {
                        const sub = submissionByStudentId.get(student.id);
                        if (!sub) {
                          return (
                            <tr key={student.id} className="bg-slate-50/40">
                              <td className="px-4 py-3 font-semibold text-slate-800">
                                {student.fullName}
                              </td>
                              <td
                                colSpan={4}
                                className="px-4 py-3 text-xs text-slate-400"
                              >
                                لم يسلّم الطالب بعد
                              </td>
                            </tr>
                          );
                        }

                        const draft = gradeDrafts[sub.id];
                        return (
                          <tr key={student.id}>
                            <td className="px-4 py-3 font-semibold text-slate-900">
                              {student.fullName}
                            </td>
                            <td className="px-4 py-3">
                              <a
                                href={sub.file_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-xs font-bold text-[#1D4ED8] hover:underline"
                              >
                                <ExternalLink className="h-3.5 w-3.5" />
                                <span>عرض الملف</span>
                              </a>
                            </td>
                            <td className="px-4 py-3">
                              <input
                                type="number"
                                dir="ltr"
                                min={0}
                                max={viewingAssignment.max_score ?? 1000}
                                value={draft?.score ?? String(sub.score ?? "")}
                                onChange={(e) =>
                                  setGradeDrafts((prev) => ({
                                    ...prev,
                                    [sub.id]: {
                                      score: e.target.value,
                                      feedback:
                                        prev[sub.id]?.feedback ??
                                        sub.feedback ??
                                        "",
                                    },
                                  }))
                                }
                                placeholder={`/ ${viewingAssignment.max_score ?? 10}`}
                                className="h-9 w-20 rounded-lg border border-[#E2E8F0] px-2 text-left text-xs outline-none focus:border-[#1D4ED8]"
                              />
                            </td>
                            <td className="px-4 py-3">
                              <input
                                type="text"
                                value={draft?.feedback ?? sub.feedback ?? ""}
                                onChange={(e) =>
                                  setGradeDrafts((prev) => ({
                                    ...prev,
                                    [sub.id]: {
                                      score:
                                        prev[sub.id]?.score ??
                                        String(sub.score ?? ""),
                                      feedback: e.target.value,
                                    },
                                  }))
                                }
                                placeholder="ملاحظة للطالب..."
                                className="h-9 w-full rounded-lg border border-[#E2E8F0] px-2.5 text-xs outline-none focus:border-[#1D4ED8]"
                              />
                            </td>
                            <td className="px-4 py-3 text-left">
                              <button
                                type="button"
                                onClick={() => handleSaveGrade(sub)}
                                disabled={savingSubmissionId === sub.id}
                                className="inline-flex items-center gap-1 rounded-lg bg-[#1D4ED8] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#1E40AF] disabled:opacity-50"
                              >
                                {savingSubmissionId === sub.id ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <Save className="h-3.5 w-3.5" />
                                )}
                                <span>حفظ</span>
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
