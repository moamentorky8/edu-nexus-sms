"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  Loader2,
  Plus,
  Trash2,
} from "lucide-react";
import {
  createAssignmentAction,
  deleteAssignmentAction,
} from "@/app/teacher/assignments/actions";
import type { TeacherClassSubjectOption } from "@/lib/teacher/queries";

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

interface AssignmentsClientProps {
  classSubjects: TeacherClassSubjectOption[];
  assignments: AssignmentRow[];
  defaultDeadline: string;
}

export function AssignmentsClient({
  classSubjects,
  assignments,
  defaultDeadline,
}: AssignmentsClientProps) {
  const router = useRouter();
  const [classSubjectId, setClassSubjectId] = useState(
    classSubjects[0]?.id ?? ""
  );
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [deadline, setDeadline] = useState(defaultDeadline);
  const [maxScore, setMaxScore] = useState(10);
  const [fileUrl, setFileUrl] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const classSubjectMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const cs of classSubjects) {
      map.set(cs.id, cs.label);
    }
    return map;
  }, [classSubjects]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback(null);

    if (!classSubjectId) {
      setFeedback({ type: "error", message: "يرجى اختيار المادة والفصل" });
      return;
    }

    setIsSaving(true);
    try {
      const result = await createAssignmentAction({
        class_subject_id: classSubjectId,
        title,
        description: description.trim() || null,
        deadline,
        max_score: maxScore,
        file_url: fileUrl.trim() || null,
      });

      if (!result.ok) {
        setFeedback({ type: "error", message: result.error });
        return;
      }

      setTitle("");
      setDescription("");
      setFileUrl("");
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

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
            <ClipboardList className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">الأسيمنتات</h2>
            <p className="text-sm text-slate-500">
              إنشاء الواجبات المنزلية وتحديد مواعيد التسليم والدرجات
            </p>
          </div>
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

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm"
      >
        <h3 className="text-base font-bold text-slate-900">
          إضافة أسيمنت جديد
        </h3>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label className="block text-sm font-semibold text-slate-700">
              المادة والفصل
            </label>
            <select
              value={classSubjectId}
              onChange={(e) => setClassSubjectId(e.target.value)}
              className="h-11 w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 text-sm outline-none focus:border-[#1D4ED8]"
            >
              {classSubjects.map((cs) => (
                <option key={cs.id} value={cs.id}>
                  {cs.label}
                </option>
              ))}
            </select>
          </div>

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
              رابط ملف الأسيمنت (اختياري)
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
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSaving || classSubjects.length === 0}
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
        {assignments.length === 0 ? (
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center text-sm text-slate-500 shadow-sm">
            لا توجد أسيمنتات مسجلة حالياً.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {assignments.map((assignment) => (
              <div
                key={assignment.id}
                className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="inline-block rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-indigo-700">
                        {(assignment.class_subject_id &&
                          classSubjectMap.get(assignment.class_subject_id)) ??
                          "مادة دراسية"}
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
                      {new Date(assignment.deadline).toLocaleDateString("ar-EG")}
                    </span>
                  </span>

                  <div className="flex items-center gap-2">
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
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
