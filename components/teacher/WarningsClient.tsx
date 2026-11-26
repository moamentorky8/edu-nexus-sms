"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Send,
} from "lucide-react";
import { sendWarningAction } from "@/app/teacher/warnings/actions";
import type { StudentOption } from "@/lib/teacher/queries";
import type { WarningSeverity } from "@/types/database";

export interface WarningRow {
  id: string;
  student_id: string | null;
  title: string;
  message: string;
  severity: WarningSeverity | null;
  is_read: boolean | null;
  created_at: string | null;
}

interface WarningsClientProps {
  students: StudentOption[];
  warnings: WarningRow[];
}

const SEVERITY_LABELS: Record<WarningSeverity, string> = {
  note: "ملاحظة",
  warning: "إنذار",
  summon: "استدعاء ولي أمر",
};

const SEVERITY_BADGE_CLASSES: Record<WarningSeverity, string> = {
  note: "bg-blue-50 text-[#1D4ED8] border-blue-200",
  warning: "bg-amber-50 text-amber-700 border-amber-200",
  summon: "bg-rose-50 text-rose-700 border-rose-200",
};

export function WarningsClient({ students, warnings }: WarningsClientProps) {
  const router = useRouter();
  const [studentId, setStudentId] = useState(students[0]?.id ?? "");
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [severity, setSeverity] = useState<WarningSeverity>("note");
  const [isSending, setIsSending] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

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

    if (!studentId) {
      setFeedback({ type: "error", message: "يرجى اختيار الطالب" });
      return;
    }

    setIsSending(true);
    try {
      const result = await sendWarningAction({
        student_id: studentId,
        title,
        message,
        severity,
      });

      if (!result.ok) {
        setFeedback({ type: "error", message: result.error });
        return;
      }

      setTitle("");
      setMessage("");
      setSeverity("note");
      setFeedback({
        type: "success",
        message: "تم إرسال التنبيه بنجاح إلى سجل الطالب وولي الأمر",
      });
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        message: "حدث خطأ غير متوقع، يرجى المحاولة لاحقاً",
      });
    } finally {
      setIsSending(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-50 text-rose-700">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">إرسال الإنذارات</h2>
            <p className="text-sm text-slate-500">
              إرسال الملاحظات والإنذارات واستدعاءات أولياء الأمور ومتابعة
              حالتها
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
        <h3 className="text-base font-bold text-slate-900">إرسال تنبيه جديد</h3>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <label className="block text-sm font-semibold text-slate-700">
              الطالب
            </label>
            <select
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              className="h-11 w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 text-sm outline-none focus:border-[#1D4ED8]"
            >
              {students.map((student) => (
                <option key={student.id} value={student.id}>
                  {student.fullName}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-semibold text-slate-700">
              العنوان
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="مثال: تنبيه بخصوص الغياب المتكرر"
              className="h-11 w-full rounded-xl border border-[#E2E8F0] px-3.5 text-sm outline-none focus:border-[#1D4ED8]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-semibold text-slate-700">
              مستوى الأهمية
            </label>
            <select
              value={severity}
              onChange={(e) => setSeverity(e.target.value as WarningSeverity)}
              className="h-11 w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 text-sm outline-none focus:border-[#1D4ED8]"
            >
              <option value="note">ملاحظة</option>
              <option value="warning">إنذار</option>
              <option value="summon">استدعاء ولي أمر</option>
            </select>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-sm font-semibold text-slate-700">
            نص الرسالة
          </label>
          <textarea
            rows={3}
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="اكتب تفاصيل الملاحظة أو الإنذار لولي الأمر..."
            className="w-full rounded-xl border border-[#E2E8F0] p-3.5 text-sm outline-none focus:border-[#1D4ED8]"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSending || students.length === 0}
            className="inline-flex items-center gap-2 rounded-xl bg-[#1D4ED8] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1E40AF] disabled:opacity-60"
          >
            {isSending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            <span>إرسال التنبيه</span>
          </button>
        </div>
      </form>

      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
        <h3 className="mb-4 text-base font-bold text-slate-900">
          التنبيهات المرسلة
        </h3>
        {warnings.length === 0 ? (
          <p className="text-sm text-slate-500">لا توجد تنبيهات مرسلة بعد.</p>
        ) : (
          <div className="space-y-3">
            {warnings.map((warning) => {
              const sev = warning.severity ?? "note";
              return (
                <div
                  key={warning.id}
                  className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-lg border px-2.5 py-0.5 text-xs font-bold ${SEVERITY_BADGE_CLASSES[sev]}`}
                      >
                        {SEVERITY_LABELS[sev]}
                      </span>
                      <span className="text-sm font-bold text-slate-900">
                        {warning.title}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span>
                        الطالب:{" "}
                        {(warning.student_id &&
                          studentNameMap.get(warning.student_id)) ??
                          "غير محدد"}
                      </span>
                      <span>•</span>
                      <span>
                        {warning.is_read ? "تمت القراءة" : "لم يُقرأ بعد"}
                      </span>
                    </div>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600">
                    {warning.message}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
