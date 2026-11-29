import { redirect } from "next/navigation";
import { BookOpen, GraduationCap, ShieldCheck, UserCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { isMissingGradeSubjectsTableError } from "@/lib/academics/grade-subjects";
import {
  ROLE_DASHBOARD_PATHS,
  ROLE_LABELS_AR,
  isUserRole,
} from "@/lib/auth/roles";
import { logServerError } from "@/lib/security/logger";
import { publicProfileSchema, validateOutput } from "@/lib/security/validation";
import { LogoutButton } from "@/components/auth/LogoutButton";

export const dynamic = "force-dynamic";

function unwrapRel<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

interface StudentAssignedSubject {
  id: string;
  code: string;
  name: string;
  track: string;
  is_graded: boolean;
}

export default async function StudentDashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, full_name, role, class_id")
    .eq("id", user.id)
    .single();

  if (profileError || !profile || !isUserRole(profile.role)) {
    if (profileError) {
      logServerError("studentDashboard.profileLookup", profileError, {
        userId: user.id,
      });
    }
    redirect("/login");
  }

  const safeProfile = validateOutput(publicProfileSchema, profile);

  if (safeProfile.role !== "student") {
    redirect(ROLE_DASHBOARD_PATHS[safeProfile.role]);
  }

  let classLabel: string | null = null;
  let gradeName: string | null = null;
  let assignedSubjects: StudentAssignedSubject[] = [];

  if (profile.class_id) {
    const { data: classRow, error: classError } = await supabase
      .from("classes")
      .select("id, name, grade_id, grades(id, name)")
      .eq("id", profile.class_id)
      .maybeSingle();

    if (classError) {
      logServerError("studentDashboard.classLookup", classError, {
        userId: user.id,
      });
    } else if (classRow) {
      const gradeRel = unwrapRel(classRow.grades);
      gradeName = gradeRel?.name ?? null;
      classLabel = gradeName ? `${gradeName} — ${classRow.name}` : classRow.name;

      if (classRow.grade_id) {
        const { data: gsRows, error: gsError } = await supabase
          .from("grade_subjects")
          .select(
            "id, subjects(id, code, name, track, is_graded)"
          )
          .eq("grade_id", classRow.grade_id);

        if (gsError) {
          if (!isMissingGradeSubjectsTableError(gsError)) {
            logServerError("studentDashboard.gradeSubjects", gsError, {
              gradeId: classRow.grade_id,
            });
          }
        } else {
          assignedSubjects = (gsRows ?? [])
            .map((row) => unwrapRel(row.subjects))
            .filter(
              (
                sub
              ): sub is {
                id: string;
                code: string | null;
                name: string;
                track: string | null;
                is_graded: boolean | null;
              } => Boolean(sub)
            )
            .map((sub) => ({
              id: sub.id,
              code: sub.code ?? "",
              name: sub.name,
              track: sub.track ?? "General",
              is_graded: sub.is_graded ?? true,
            }))
            .sort((a, b) => a.name.localeCompare(b.name, "en"));
        }
      }
    }
  }

  const roleLabel = ROLE_LABELS_AR[safeProfile.role];

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <header className="border-b border-[#E2E8F0] bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1D4ED8] text-white">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900">
                بوابة المدرسة الذكية
              </p>
              <p className="text-xs text-slate-500">EduNexus SMS</p>
            </div>
          </div>

          <LogoutButton />
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-6 py-10">
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-8 shadow-sm">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-[#1D4ED8]">
                <ShieldCheck className="h-4 w-4" />
                <span>لوحة تحكم {roleLabel}</span>
              </div>
              <h1 className="text-2xl font-bold text-slate-900">
                مرحباً، {safeProfile.full_name}
              </h1>
              <p className="text-sm text-slate-500">
                تم تسجيل دخولك بنجاح وتوجيهك إلى بوابتك المخصصة.
              </p>
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100 text-[#1D4ED8]">
                <UserCheck className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs text-slate-500">الفصل الدراسي</p>
                <p dir="ltr" className="text-left text-sm font-bold text-slate-900">
                  {classLabel ?? "غير معين"}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-[#1D4ED8]">
                <BookOpen className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  المواد الدراسية المقررة للصف
                </h2>
                {gradeName && (
                  <p dir="ltr" className="text-left text-xs text-slate-500">
                    {gradeName}
                  </p>
                )}
              </div>
            </div>

            <span className="rounded-lg bg-blue-50 px-3 py-1 text-xs font-bold text-[#1D4ED8]">
              {assignedSubjects.length} مادة
            </span>
          </div>

          {assignedSubjects.length === 0 ? (
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-6 text-center text-sm text-slate-500">
              لم يتم ربط مواد دراسية بهذا الصف بعد. يرجى مراجعة الإدارة.
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {assignedSubjects.map((subject) => (
                <div
                  key={subject.id}
                  className="flex flex-col justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p
                      dir="ltr"
                      className="text-left text-sm font-bold text-slate-900"
                    >
                      {subject.name}
                    </p>
                    {subject.code && (
                      <span
                        dir="ltr"
                        className="shrink-0 rounded-md border border-[#E2E8F0] bg-white px-2 py-0.5 font-mono text-[11px] font-bold text-slate-700"
                      >
                        {subject.code}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
                    <span className="rounded-md bg-white px-2 py-0.5 text-slate-600">
                      {subject.track}
                    </span>
                    <span
                      className={`rounded-md px-2 py-0.5 ${
                        subject.is_graded
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-200/70 text-slate-600"
                      }`}
                    >
                      {subject.is_graded
                        ? "Graded • مضافة للمجموع"
                        : "Non-Graded • غير مضافة"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
