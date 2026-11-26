import Link from "next/link";
import {
  ArrowLeft,
  GraduationCap,
  ShieldCheck,
  UserCheck,
  Users,
} from "lucide-react";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireAdminOrRedirect } from "@/lib/security/admin-guard";
import { logServerError } from "@/lib/security/logger";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const admin = await requireAdminOrRedirect();
  const supabaseAdmin = createAdminClient();

  const [totalRes, teachersRes, studentsRes, parentsRes] = await Promise.all([
    supabaseAdmin.from("profiles").select("id", { count: "exact", head: true }),
    supabaseAdmin
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("role", "teacher"),
    supabaseAdmin
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("role", "student"),
    supabaseAdmin
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("role", "parent"),
  ]);

  const countErrors = [
    totalRes.error,
    teachersRes.error,
    studentsRes.error,
    parentsRes.error,
  ].filter(Boolean);

  if (countErrors.length > 0) {
    logServerError("adminDashboard.liveCounts", countErrors[0]);
  }

  const stats = [
    {
      label: "إجمالي المستخدمين",
      value: totalRes.count ?? 0,
      icon: Users,
      tone: "bg-blue-50 text-[#1D4ED8]",
    },
    {
      label: "المعلمون",
      value: teachersRes.count ?? 0,
      icon: UserCheck,
      tone: "bg-emerald-50 text-emerald-700",
    },
    {
      label: "الطلاب",
      value: studentsRes.count ?? 0,
      icon: GraduationCap,
      tone: "bg-indigo-50 text-indigo-700",
    },
    {
      label: "أولياء الأمور",
      value: parentsRes.count ?? 0,
      icon: ShieldCheck,
      tone: "bg-amber-50 text-amber-700",
    },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-[#1D4ED8]">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>مركز الإدارة</span>
            </span>
            <h2 className="text-2xl font-bold text-slate-900">
              مرحباً، {admin.fullName}
            </h2>
            <p className="text-sm text-slate-500">
              إدارة المستخدمين والصلاحيات والهيكل المدرسي من مكان واحد.
            </p>
          </div>

          <Link
            href="/admin/users"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1E40AF]"
          >
            <span>إدارة المستخدمين والصلاحيات</span>
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ label, value, icon: Icon, tone }) => (
          <div
            key={label}
            className="flex items-center justify-between rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm"
          >
            <div className="space-y-1">
              <p className="text-xs font-medium text-slate-500">{label}</p>
              <p className="text-2xl font-bold text-slate-900">{value}</p>
            </div>
            <div
              className={`flex h-11 w-11 items-center justify-center rounded-xl ${tone}`}
            >
              <Icon className="h-5 w-5" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
