"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, FileClock, Search, Shield } from "lucide-react";
import type { AuditLogEntry } from "@/lib/security/audit-log";

interface AuditLogsClientProps {
  logs: AuditLogEntry[];
  auditLogsAvailable: boolean;
}

const ACTION_BADGE_MAP: Record<string, { label: string; className: string }> = {
  PERMANENT_DELETE_USER: {
    label: "حذف نهائي",
    className: "border-rose-200 bg-rose-50 text-rose-700",
  },
  SUSPEND_USER: {
    label: "إيقاف حساب",
    className: "border-amber-200 bg-amber-50 text-amber-800",
  },
  ACTIVATE_USER: {
    label: "تفعيل حساب",
    className: "border-emerald-200 bg-emerald-50 text-emerald-700",
  },
  CREATE_USER: {
    label: "إنشاء حساب",
    className: "border-blue-200 bg-blue-50 text-[#1D4ED8]",
  },
};

function formatDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat("ar-EG", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function AuditLogsClient({
  logs,
  auditLogsAvailable,
}: AuditLogsClientProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [actionFilter, setActionFilter] = useState<string>("all");

  const distinctActions = useMemo(() => {
    return Array.from(new Set(logs.map((l) => l.action))).sort();
  }, [logs]);

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return logs.filter((log) => {
      if (actionFilter !== "all" && log.action !== actionFilter) {
        return false;
      }
      if (!q) return true;
      const detailsStr = log.details ? JSON.stringify(log.details).toLowerCase() : "";
      return (
        log.action.toLowerCase().includes(q) ||
        (log.actor_email?.toLowerCase().includes(q) ?? false) ||
        (log.target_email?.toLowerCase().includes(q) ?? false) ||
        detailsStr.includes(q)
      );
    });
  }, [logs, searchQuery, actionFilter]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {!auditLogsAvailable && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-900 shadow-sm">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <div className="space-y-1">
            <p>
              جدول{" "}
              <code dir="ltr" className="rounded bg-amber-100 px-1.5 py-0.5">
                audit_logs
              </code>{" "}
              غير موجود بعد في قاعدة بيانات Supabase.
            </p>
            <p className="font-normal text-amber-800">
              لتفعيل سجل التدقيق، قم بتشغيل الملف{" "}
              <code dir="ltr" className="rounded bg-amber-100 px-1.5 py-0.5">
                supabase/migrations/20261129000009_super_admin_payments_audit.sql
              </code>{" "}
              في Supabase SQL Editor.
            </p>
          </div>
        </div>
      )}

      <div className="flex flex-col gap-4 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-[#1D4ED8]">
            <FileClock className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-slate-900">سجل التدقيق</h2>
              <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-bold text-[#1D4ED8]">
                {filteredLogs.length}
              </span>
            </div>
            <p className="text-sm text-slate-500">
              عرض العمليات الإدارية الحساسة (الإيقاف، التفعيل، الإنشاء، والحذف
              النهائي)
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-4 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث ببريد المنفذ أو المستهدف أو الإجراء..."
              className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] pl-4 pr-10 text-sm text-slate-900 outline-none focus:border-[#1D4ED8] focus:bg-white"
            />
          </div>

          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="h-10 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-xs font-bold text-slate-700 outline-none focus:border-[#1D4ED8]"
          >
            <option value="all">كل الإجراءات</option>
            {distinctActions.map((act) => (
              <option key={act} value={act}>
                {act}
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto rounded-xl border border-[#E2E8F0]">
          <table className="w-full min-w-[820px] text-right text-sm">
            <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-bold text-slate-500">
              <tr>
                <th className="px-4 py-3">الوقت</th>
                <th className="px-4 py-3">الإجراء</th>
                <th className="px-4 py-3">المنفذ (Actor)</th>
                <th className="px-4 py-3">المستخدم المستهدف</th>
                <th className="px-4 py-3">التفاصيل</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] bg-white">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-10 text-center text-sm text-slate-500"
                  >
                    لا توجد سجلات تدقيق مطابقة حالياً.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => {
                  const cfg = ACTION_BADGE_MAP[log.action] ?? {
                    label: log.action,
                    className: "border-slate-200 bg-slate-100 text-slate-700",
                  };
                  return (
                    <tr key={log.id} className="hover:bg-[#F8FAFC]/70">
                      <td className="whitespace-nowrap px-4 py-3 text-xs font-medium text-slate-600">
                        {formatDateTime(log.created_at)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col items-start gap-1">
                          <span
                            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-0.5 text-xs font-bold ${cfg.className}`}
                          >
                            <Shield className="h-3 w-3" />
                            <span>{cfg.label}</span>
                          </span>
                          <span
                            dir="ltr"
                            className="font-mono text-[10px] text-slate-400"
                          >
                            {log.action}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <p
                          dir="ltr"
                          className="text-right text-xs font-semibold text-slate-800"
                        >
                          {log.actor_email ?? log.actor_id ?? "—"}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p
                          dir="ltr"
                          className="text-right text-xs font-semibold text-slate-800"
                        >
                          {log.target_email ?? log.target_user_id ?? "—"}
                        </p>
                      </td>
                      <td className="max-w-xs px-4 py-3">
                        {log.details ? (
                          <code
                            dir="ltr"
                            className="block truncate rounded-lg bg-[#F8FAFC] px-2 py-1 font-mono text-[11px] text-slate-600"
                            title={JSON.stringify(log.details)}
                          >
                            {JSON.stringify(log.details)}
                          </code>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
