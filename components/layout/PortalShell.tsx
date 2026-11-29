"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AlertTriangle,
  BookOpen,
  CalendarCheck,
  ClipboardList,
  FileClock,
  FileText,
  GraduationCap,
  LayoutDashboard,
  Menu,
  NotebookPen,
  ShieldCheck,
  Users,
  Wallet,
  X,
  type LucideIcon,
} from "lucide-react";
import { LogoutButton } from "@/components/auth/LogoutButton";

export type PortalNavIconName =
  | "dashboard"
  | "academics"
  | "users"
  | "fees"
  | "audit"
  | "warnings"
  | "attendance"
  | "lessons"
  | "assignments"
  | "grades";

const ICON_MAP: Record<PortalNavIconName, LucideIcon> = {
  dashboard: LayoutDashboard,
  academics: BookOpen,
  users: Users,
  fees: Wallet,
  audit: FileClock,
  warnings: AlertTriangle,
  attendance: CalendarCheck,
  lessons: FileText,
  assignments: ClipboardList,
  grades: NotebookPen,
};

export interface PortalNavItem {
  label: string;
  href: string;
  icon: PortalNavIconName;
  section?: string;
}

interface PortalShellProps {
  portalTitle: string;
  roleLabel: string;
  homeHref: string;
  userName: string;
  userEmail: string | null;
  navItems: PortalNavItem[];
  children: ReactNode;
}

export function PortalShell({
  portalTitle,
  roleLabel,
  homeHref,
  userName,
  userEmail,
  navItems,
  children,
}: PortalShellProps) {
  const pathname = usePathname();
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  function isActivePath(href: string): boolean {
    if (href === "/admin" || href === "/teacher") {
      return pathname === href;
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  const sections = Array.from(
    new Set(navItems.map((item) => item.section ?? "القائمة الرئيسية"))
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      {isMobileOpen && (
        <div
          onClick={() => setIsMobileOpen(false)}
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-sm lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 right-0 z-50 flex w-72 flex-col border-l border-[#E2E8F0] bg-white transition-transform duration-200 ease-in-out lg:translate-x-0 ${
          isMobileOpen ? "translate-x-0" : "translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-[#E2E8F0] px-5">
          <Link href={homeHref} className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1D4ED8] text-white shadow-sm shadow-blue-700/20">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900">
                بوابة المدرسة الذكية
              </p>
              <p className="text-[11px] font-semibold text-[#1D4ED8]">
                EduNexus SMS
              </p>
            </div>
          </Link>

          <button
            type="button"
            onClick={() => setIsMobileOpen(false)}
            aria-label="إغلاق القائمة"
            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-5 overflow-y-auto px-4 py-5">
          {sections.map((sectionTitle) => {
            const sectionItems = navItems.filter(
              (item) => (item.section ?? "القائمة الرئيسية") === sectionTitle
            );

            return (
              <div key={sectionTitle} className="space-y-1.5">
                <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  {sectionTitle}
                </p>
                {sectionItems.map((item) => {
                  const Icon = ICON_MAP[item.icon];
                  const active = isActivePath(item.href);

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setIsMobileOpen(false)}
                      className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                        active
                          ? "bg-[#1D4ED8] text-white shadow-sm shadow-blue-700/20"
                          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                      }`}
                    >
                      <Icon
                        className={`h-5 w-5 shrink-0 ${
                          active ? "text-white" : "text-slate-400"
                        }`}
                      />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            );
          })}
        </nav>

        <div className="border-t border-[#E2E8F0] p-4">
          <div className="flex items-center gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-[#1D4ED8]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-bold text-slate-900">
                {userName}
              </p>
              {userEmail && (
                <p
                  dir="ltr"
                  className="truncate text-right text-[11px] text-slate-500"
                >
                  {userEmail}
                </p>
              )}
            </div>
          </div>
        </div>
      </aside>

      <div className="flex min-h-screen flex-col lg:pr-72">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#E2E8F0] bg-white/95 px-4 backdrop-blur sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setIsMobileOpen(true)}
              aria-label="فتح القائمة"
              className="rounded-xl border border-[#E2E8F0] bg-white p-2 text-slate-600 transition hover:bg-slate-50 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="text-base font-bold text-slate-900 sm:text-lg">
              {portalTitle}
            </h1>
          </div>

          <div className="flex items-center gap-3 sm:gap-4">
            <div className="hidden items-center gap-2.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-1.5 sm:flex">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              <span className="text-sm font-semibold text-slate-800">
                {userName}
              </span>
              <span className="rounded-md bg-blue-100 px-2 py-0.5 text-[11px] font-bold text-[#1D4ED8]">
                {roleLabel}
              </span>
            </div>

            <LogoutButton />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
