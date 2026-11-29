import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  CalendarCheck,
  ClipboardList,
  FileText,
  NotebookPen,
  ShieldCheck,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { isAdminRole } from "@/lib/auth/roles";
import { requireRoleAccessOrRedirect } from "@/lib/security/admin-guard";
import {
  PERMISSION_KEYS,
  PERMISSION_LABELS,
  hasPermission,
  type PermissionKey,
} from "@/lib/security/permissions";

export const dynamic = "force-dynamic";

interface QuickModuleCard {
  permission: PermissionKey;
  title: string;
  description: string;
  href: string;
  icon: LucideIcon;
  tone: string;
}

const TEACHER_MODULES: readonly QuickModuleCard[] = [
  {
    permission: "manage_attendance",
    title: "تسجيل الغياب",
    description: "رصد حضور وغياب الطلاب حسب الفصل والحصة وتاريخ اليوم.",
    href: "/teacher/attendance",
    icon: CalendarCheck,
    tone: "bg-blue-50 text-[#1D4ED8]",
  },
  {
    permission: "manage_lessons",
    title: "الحصص والملفات",
    description: "نشر الحصص الدراسية وروابط الفيديو والملفات التعليمية.",
    href: "/teacher/lessons",
    icon: FileText,
    tone: "bg-emerald-50 text-emerald-700",
  },
  {
    permission: "manage_assignments",
    title: "الأسيمنتات",
    description: "إنشاء الواجبات وتحديد مواعيد التسليم والدرجات القصوى.",
    href: "/teacher/assignments",
    icon: ClipboardList,
    tone: "bg-indigo-50 text-indigo-700",
  },
  {
    permission: "manage_grades",
    title: "رصد الدرجات",
    description: "تسجيل وتحديث درجات أعمال السنة ومنتصف العام والامتحان النهائي.",
    href: "/teacher/grades",
    icon: NotebookPen,
    tone: "bg-amber-50 text-amber-700",
  },
  {
    permission: "send_warnings",
    title: "إرسال الإنذارات",
    description: "إرسال الملاحظات والإنذارات واستدعاءات أولياء الأمور.",
    href: "/teacher/warnings",
    icon: AlertTriangle,
    tone: "bg-rose-50 text-rose-700",
  },
  {
    permission: "manage_users",
    title: "المستخدمين والصلاحيات",
    description: "إدارة حسابات النظام وتعديل الصلاحيات الممنوحة.",
    href: "/admin/users",
    icon: Users,
    tone: "bg-slate-100 text-slate-700",
  },
  {
    permission: "manage_academics",
    title: "الهيكل الدراسي",
    description: "إدارة الصفوف الدراسية والفصول والمواد التعليمية.",
    href: "/admin/academics",
    icon: BookOpen,
    tone: "bg-cyan-50 text-cyan-700",
  },
  {
    permission: "manage_fees",
    title: "المصاريف",
    description: "متابعة الرسوم الدراسية ومراجعة إيصالات السداد.",
    href: "/admin/fees",
    icon: Wallet,
    tone: "bg-purple-50 text-purple-700",
  },
];

export default async function TeacherDashboardPage() {
  const user = await requireRoleAccessOrRedirect(["teacher", "admin"]);

  const activePermissions = isAdminRole(user.role)
    ? [...PERMISSION_KEYS]
    : user.permissions;

  const grantedModules = TEACHER_MODULES.filter((mod) => {
    if (mod.permission === "manage_fees" && !isAdminRole(user.role)) {
      return false;
    }
    return hasPermission(user.role, user.permissions, mod.permission);
  });

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm sm:p-8">
        <div className="space-y-4">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-[#1D4ED8]">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>لوحة تحكم المعلم</span>
            </span>
            <h2 className="text-2xl font-bold text-slate-900">
              مرحباً، {user.fullName}
            </h2>
            <p className="text-sm text-slate-500">
              الأقسام المتاحة في قائمتك تتحدث تلقائياً وفق الصلاحيات الممنوحة
              لحسابك.
            </p>
          </div>

          <div className="border-t border-[#E2E8F0] pt-4">
            <p className="mb-2.5 text-xs font-bold text-slate-500">
              الصلاحيات الفعّالة ({activePermissions.length})
            </p>
            {activePermissions.length === 0 ? (
              <p className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-xs font-medium text-slate-500">
                لا توجد صلاحيات مفعّلة لحسابك حالياً. يرجى مراجعة إدارة
                المدرسة.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {activePermissions.map((perm) => (
                  <span
                    key={perm}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50/70 px-3 py-1.5 text-xs font-bold text-[#1D4ED8]"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>{PERMISSION_LABELS[perm]}</span>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {grantedModules.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {grantedModules.map(
            ({ title, description, href, icon: Icon, tone }) => (
              <Link
                key={href}
                href={href}
                className="group flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm transition hover:border-blue-200 hover:shadow-md"
              >
                <div className="space-y-3">
                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-xl ${tone}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-base font-bold text-slate-900 group-hover:text-[#1D4ED8]">
                      {title}
                    </h3>
                    <p className="text-xs leading-relaxed text-slate-500">
                      {description}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex items-center gap-1.5 text-xs font-bold text-[#1D4ED8]">
                  <span>فتح القسم</span>
                  <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-1" />
                </div>
              </Link>
            )
          )}
        </div>
      )}
    </div>
  );
}
