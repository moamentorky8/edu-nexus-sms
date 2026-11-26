import { redirect } from "next/navigation";
import { GraduationCap, ShieldCheck, UserCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import {
  ROLE_DASHBOARD_PATHS,
  ROLE_LABELS_AR,
  isUserRole,
} from "@/lib/auth/roles";
import { logServerError } from "@/lib/security/logger";
import { publicProfileSchema, validateOutput } from "@/lib/security/validation";
import type { UserRole } from "@/types/database";
import { LogoutButton } from "@/components/auth/LogoutButton";

interface PlaceholderDashboardProps {
  expectedRole: UserRole;
}

export async function PlaceholderDashboard({
  expectedRole,
}: PlaceholderDashboardProps) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, full_name, role")
    .eq("id", user.id)
    .single();

  if (profileError || !profile || !isUserRole(profile.role)) {
    if (profileError) {
      logServerError("dashboard.profileLookup", profileError, {
        userId: user.id,
      });
    }
    redirect("/login");
  }

  const safeProfile = validateOutput(publicProfileSchema, profile);

  if (safeProfile.role !== expectedRole) {
    redirect(ROLE_DASHBOARD_PATHS[safeProfile.role]);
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

      <main className="mx-auto max-w-5xl px-6 py-12">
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
                <p className="text-xs text-slate-500">الدور الوظيفي</p>
                <p className="text-sm font-bold text-slate-900">
                  {roleLabel}{" "}
                  <span className="font-mono text-xs font-medium text-slate-500">
                    ({safeProfile.role})
                  </span>
                </p>
              </div>
            </div>
          </div>

          <div className="mt-8 grid gap-4 border-t border-[#E2E8F0] pt-6 sm:grid-cols-2">
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <p className="text-xs font-medium text-slate-500">الاسم الكامل</p>
              <p className="mt-1 text-sm font-semibold text-slate-900">
                {safeProfile.full_name}
              </p>
            </div>
            <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <p className="text-xs font-medium text-slate-500">
                البريد الإلكتروني
              </p>
              <p
                dir="ltr"
                className="mt-1 text-right text-sm font-semibold text-slate-900"
              >
                {user.email}
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
