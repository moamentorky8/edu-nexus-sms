"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  BookOpen,
  Calendar,
  CheckCircle2,
  Layers,
  Link2,
  School,
  UserCheck,
  X,
  type LucideIcon,
} from "lucide-react";
import {
  deleteAcademicYear,
  deleteClass,
  deleteClassSubject,
  deleteGrade,
  deleteSubject,
} from "@/app/admin/academics/actions";
import { AcademicYearsTab } from "@/components/admin/academics/AcademicYearsTab";
import { ClassesTab } from "@/components/admin/academics/ClassesTab";
import { ClassSubjectsTab } from "@/components/admin/academics/ClassSubjectsTab";
import { ConfirmDeleteModal } from "@/components/admin/academics/ConfirmDeleteModal";
import { GradesTab } from "@/components/admin/academics/GradesTab";
import { GradeSubjectsTab } from "@/components/admin/academics/GradeSubjectsTab";
import { SubjectsTab } from "@/components/admin/academics/SubjectsTab";
import type {
  AcademicYearItem,
  ClassItem,
  ClassSubjectItem,
  FeedbackMessage,
  GradeItem,
  SubjectItem,
  TeacherOption,
} from "@/lib/admin/academics-types";

type TabKey =
  | "years"
  | "grades"
  | "classes"
  | "subjects"
  | "grade-subjects"
  | "assignments";

type DeletableTabKey =
  | "years"
  | "grades"
  | "classes"
  | "subjects"
  | "assignments";

interface AcademicsClientProps {
  years: AcademicYearItem[];
  grades: GradeItem[];
  classes: ClassItem[];
  subjects: SubjectItem[];
  classSubjects: ClassSubjectItem[];
  teachers: TeacherOption[];
  gradeSubjectsAvailable: boolean;
}

export function AcademicsClient({
  years,
  grades,
  classes,
  subjects,
  classSubjects,
  teachers,
  gradeSubjectsAvailable,
}: AcademicsClientProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabKey>("subjects");
  const [feedback, setFeedback] = useState<FeedbackMessage | null>(null);
  const [pendingDelete, setPendingDelete] = useState<{
    tab: DeletableTabKey;
    id: string;
    label: string;
  } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(null), 4500);
    return () => clearTimeout(timer);
  }, [feedback]);

  const linkedPairsCount = subjects.reduce(
    (sum, subject) => sum + subject.grade_ids.length,
    0
  );

  const tabs: ReadonlyArray<{
    key: TabKey;
    label: string;
    count: number;
    icon: LucideIcon;
  }> = [
    {
      key: "years",
      label: "السنين الدراسية",
      count: years.length,
      icon: Calendar,
    },
    {
      key: "grades",
      label: "الصفوف الدراسية",
      count: grades.length,
      icon: Layers,
    },
    {
      key: "classes",
      label: "الفصول",
      count: classes.length,
      icon: School,
    },
    {
      key: "subjects",
      label: "المواد الدراسية",
      count: subjects.length,
      icon: BookOpen,
    },
    {
      key: "grade-subjects",
      label: "مواد الصفوف",
      count: linkedPairsCount,
      icon: Link2,
    },
    {
      key: "assignments",
      label: "توزيع المدرسين",
      count: classSubjects.length,
      icon: UserCheck,
    },
  ];

  async function handleConfirmDelete() {
    if (!pendingDelete) return;
    setIsDeleting(true);
    try {
      const actionMap = {
        years: deleteAcademicYear,
        grades: deleteGrade,
        classes: deleteClass,
        subjects: deleteSubject,
        assignments: deleteClassSubject,
      };
      const result = await actionMap[pendingDelete.tab](pendingDelete.id);
      if (!result.ok) {
        setFeedback({ type: "error", message: result.error });
        return;
      }
      setFeedback({
        type: "success",
        message: `تم حذف "${pendingDelete.label}" بنجاح`,
      });
      setPendingDelete(null);
      router.refresh();
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {!gradeSubjectsAvailable && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-900 shadow-sm">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <div className="space-y-1">
            <p>
              جدول الربط{" "}
              <code dir="ltr" className="rounded bg-amber-100 px-1.5 py-0.5">
                grade_subjects
              </code>{" "}
              غير موجود في قاعدة بيانات Supabase بعد.
            </p>
            <p className="font-normal text-amber-800">
              لتفعيل ربط المواد بالصفوف، قم بتشغيل محتوى الملف{" "}
              <code dir="ltr" className="rounded bg-amber-100 px-1.5 py-0.5">
                supabase/migrations/20261129000008_grade_subjects.sql
              </code>{" "}
              في Supabase SQL Editor.
            </p>
          </div>
        </div>
      )}

      {feedback && (
        <div
          role="status"
          className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm font-semibold shadow-sm ${
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          <div className="flex items-center gap-2.5">
            {feedback.type === "success" ? (
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
            ) : (
              <AlertCircle className="h-5 w-5 shrink-0 text-rose-600" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="إغلاق التنبيه"
            className="rounded-lg p-1 opacity-70 transition hover:opacity-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-[#1D4ED8]">
            <BookOpen className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">الهيكل الدراسي</h2>
            <p className="text-sm text-slate-500">
              إدارة السنين الدراسية، الصفوف، الفصول، المواد، ربط مواد الصفوف،
              وتوزيع المدرسين
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-5 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm">
        <div className="flex flex-wrap gap-2 border-b border-[#E2E8F0] pb-4">
          {tabs.map(({ key, label, count, icon: Icon }) => {
            const active = activeTab === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setActiveTab(key)}
                className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                  active
                    ? "bg-[#1D4ED8] text-white shadow-sm"
                    : "border border-[#E2E8F0] bg-[#F8FAFC] text-slate-600 hover:bg-slate-100"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{label}</span>
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[11px] ${
                    active
                      ? "bg-white/20 text-white"
                      : "bg-white text-slate-500"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {activeTab === "years" && (
          <AcademicYearsTab
            years={years}
            onNotify={setFeedback}
            onSuccessRefresh={() => router.refresh()}
            onRequestDelete={(item) =>
              setPendingDelete({ tab: "years", ...item })
            }
          />
        )}

        {activeTab === "grades" && (
          <GradesTab
            grades={grades}
            onNotify={setFeedback}
            onSuccessRefresh={() => router.refresh()}
            onRequestDelete={(item) =>
              setPendingDelete({ tab: "grades", ...item })
            }
          />
        )}

        {activeTab === "classes" && (
          <ClassesTab
            classes={classes}
            grades={grades}
            years={years}
            onNotify={setFeedback}
            onSuccessRefresh={() => router.refresh()}
            onRequestDelete={(item) =>
              setPendingDelete({ tab: "classes", ...item })
            }
          />
        )}

        {activeTab === "subjects" && (
          <SubjectsTab
            subjects={subjects}
            grades={grades}
            onNotify={setFeedback}
            onSuccessRefresh={() => router.refresh()}
            onRequestDelete={(item) =>
              setPendingDelete({ tab: "subjects", ...item })
            }
            onNavigateGradeSubjects={() => setActiveTab("grade-subjects")}
          />
        )}

        {activeTab === "grade-subjects" && (
          <GradeSubjectsTab
            grades={grades}
            subjects={subjects}
            onNotify={setFeedback}
            onSuccessRefresh={() => router.refresh()}
          />
        )}

        {activeTab === "assignments" && (
          <ClassSubjectsTab
            classSubjects={classSubjects}
            classes={classes}
            subjects={subjects}
            teachers={teachers}
            onNotify={setFeedback}
            onSuccessRefresh={() => router.refresh()}
            onRequestDelete={(item) =>
              setPendingDelete({ tab: "assignments", ...item })
            }
            onNavigateGradeSubjects={() => setActiveTab("grade-subjects")}
          />
        )}
      </div>

      <ConfirmDeleteModal
        isOpen={pendingDelete !== null}
        title="تأكيد الحذف"
        description={
          pendingDelete
            ? `هل أنت متأكد من حذف "${pendingDelete.label}"؟ قد يؤدي ذلك إلى حذف السجلات المرتبطة به.`
            : ""
        }
        isDeleting={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => !isDeleting && setPendingDelete(null)}
      />
    </div>
  );
}
