"use client";

import { useMemo, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  FileText,
  FileUp,
  Loader2,
  Plus,
  Trash2,
  Video,
} from "lucide-react";
import {
  createLessonAction,
  deleteLessonAction,
} from "@/app/teacher/lessons/actions";
import type { TeacherClassSubjectOption } from "@/lib/teacher/queries";

export interface LessonRow {
  id: string;
  class_subject_id: string | null;
  title: string;
  description: string | null;
  video_url: string | null;
  file_url: string | null;
  created_at: string | null;
}

interface LessonsClientProps {
  classSubjects: TeacherClassSubjectOption[];
  lessons: LessonRow[];
}

export function LessonsClient({ classSubjects, lessons }: LessonsClientProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedClassSubjectId, setSelectedClassSubjectId] = useState(
    classSubjects[0]?.id ?? ""
  );
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [fileUrl, setFileUrl] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const selectedClassSubject = useMemo(
    () => classSubjects.find((cs) => cs.id === selectedClassSubjectId) ?? null,
    [classSubjects, selectedClassSubjectId]
  );

  const filteredLessons = useMemo(
    () =>
      lessons.filter(
        (lesson) => lesson.class_subject_id === selectedClassSubjectId
      ),
    [lessons, selectedClassSubjectId]
  );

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
      formData.set("video_url", videoUrl.trim());
      formData.set("file_url", fileUrl.trim());
      if (selectedFile) {
        formData.set("file", selectedFile);
      }

      const result = await createLessonAction(formData);
      if (!result.ok) {
        setFeedback({ type: "error", message: result.error });
        return;
      }

      setTitle("");
      setDescription("");
      setVideoUrl("");
      setFileUrl("");
      setSelectedFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      setFeedback({ type: "success", message: "تمت إضافة الحصة بنجاح" });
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

  async function handleDelete(lessonId: string) {
    setFeedback(null);
    setDeletingId(lessonId);
    try {
      const result = await deleteLessonAction(lessonId);
      if (!result.ok) {
        setFeedback({ type: "error", message: result.error });
        return;
      }
      setFeedback({ type: "success", message: "تم حذف الحصة بنجاح" });
      router.refresh();
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-4 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <FileText className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">الحصص والملفات</h2>
            <p className="text-sm text-slate-500">
              نشر الدروس والملفات التعليمية للفصل والمادة المختارة فقط
            </p>
          </div>
        </div>

        <div className="w-full sm:w-80">
          <label className="mb-1.5 block text-xs font-bold text-slate-600">
            اختر الفصل والمادة
          </label>
          <select
            value={selectedClassSubjectId}
            onChange={(e) => setSelectedClassSubjectId(e.target.value)}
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
                إضافة حصة جديدة
              </h3>
              {selectedClassSubject && (
                <span className="rounded-lg bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                  {selectedClassSubject.label}
                </span>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="block text-sm font-semibold text-slate-700">
                  عنوان الحصة
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="مثال: الدرس الأول - المعادلات الخطية"
                  className="h-11 w-full rounded-xl border border-[#E2E8F0] px-3.5 text-sm outline-none focus:border-[#1D4ED8]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-sm font-semibold text-slate-700">
                  رابط الفيديو (اختياري)
                </label>
                <input
                  type="url"
                  dir="ltr"
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  placeholder="https://..."
                  className="h-11 w-full rounded-xl border border-[#E2E8F0] px-3.5 text-left text-sm outline-none focus:border-[#1D4ED8]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-sm font-semibold text-slate-700">
                  رفع ملف الحصة (اختياري، حتى 10MB)
                </label>
                <label className="flex h-11 cursor-pointer items-center gap-2.5 rounded-xl border border-dashed border-slate-300 bg-[#F8FAFC] px-3.5 text-xs font-semibold text-slate-600 transition hover:border-[#1D4ED8] hover:text-[#1D4ED8]">
                  <FileUp className="h-4 w-4 shrink-0" />
                  <span className="truncate">
                    {selectedFile
                      ? selectedFile.name
                      : "اختر ملف PDF أو عرض تقديمي أو صورة..."}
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
                  أو رابط ملف خارجي (اختياري)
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
                وصف الحصة (اختياري)
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="ملخص سريع لأهداف ومحتوى الحصة..."
                className="w-full rounded-xl border border-[#E2E8F0] p-3.5 text-sm outline-none focus:border-[#1D4ED8]"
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
                <span>نشر الحصة</span>
              </button>
            </div>
          </form>

          <div className="space-y-3">
            {filteredLessons.length === 0 ? (
              <div className="rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center text-sm text-slate-500 shadow-sm">
                لا توجد حصص منشورة لهذا الفصل وهذه المادة حالياً.
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {filteredLessons.map((lesson) => (
                  <div
                    key={lesson.id}
                    className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="inline-block rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-bold text-[#1D4ED8]">
                            {selectedClassSubject?.label}
                          </span>
                          <h4 className="mt-1.5 text-base font-bold text-slate-900">
                            {lesson.title}
                          </h4>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleDelete(lesson.id)}
                          disabled={deletingId === lesson.id}
                          className="rounded-lg p-1.5 text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
                          aria-label="حذف الحصة"
                        >
                          {deletingId === lesson.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Trash2 className="h-4 w-4" />
                          )}
                        </button>
                      </div>

                      {lesson.description && (
                        <p className="text-xs leading-relaxed text-slate-600">
                          {lesson.description}
                        </p>
                      )}
                    </div>

                    {(lesson.video_url || lesson.file_url) && (
                      <div className="mt-4 flex flex-wrap gap-2 border-t border-[#E2E8F0] pt-3">
                        {lesson.video_url && (
                          <a
                            href={lesson.video_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-slate-700 hover:text-[#1D4ED8]"
                          >
                            <Video className="h-3.5 w-3.5" />
                            <span>مشاهدة الفيديو</span>
                          </a>
                        )}
                        {lesson.file_url && (
                          <a
                            href={lesson.file_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-slate-700 hover:text-[#1D4ED8]"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            <span>فتح الملف</span>
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
