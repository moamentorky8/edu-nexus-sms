"use client";

import { CheckCircle2, Clock, Percent, Wallet } from "lucide-react";

interface FinanceKpiCardsProps {
  totalCollected: number;
  totalRemaining: number;
  totalExpected: number;
  collectionRate: number;
  selectedYearLabel: string;
}

function formatCurrency(amount: number): string {
  return `${amount.toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })} ج.م`;
}

export function FinanceKpiCards({
  totalCollected,
  totalRemaining,
  totalExpected,
  collectionRate,
  selectedYearLabel,
}: FinanceKpiCardsProps) {
  const safeRate = Math.min(100, Math.max(0, collectionRate));

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-slate-500">
              إجمالي المحصّل ({selectedYearLabel})
            </p>
            <p
              dir="ltr"
              className="text-right text-2xl font-bold text-emerald-700"
            >
              {formatCurrency(totalCollected)}
            </p>
          </div>
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-5 w-5" />
          </div>
        </div>
        <p className="mt-2 text-[11px] font-medium text-slate-400">
          مجموع المدفوعات المستلمة فعلياً
        </p>
      </div>

      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-slate-500">
              المتبقي قيد التحصيل
            </p>
            <p
              dir="ltr"
              className="text-right text-2xl font-bold text-amber-700"
            >
              {formatCurrency(totalRemaining)}
            </p>
          </div>
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
            <Clock className="h-5 w-5" />
          </div>
        </div>
        <p className="mt-2 text-[11px] font-medium text-slate-400">
          إجمالي المبالغ المستحقة غير المسددة
        </p>
      </div>

      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-slate-500">
              إجمالي الإيرادات المتوقعة
            </p>
            <p
              dir="ltr"
              className="text-right text-2xl font-bold text-slate-900"
            >
              {formatCurrency(totalExpected)}
            </p>
          </div>
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#1D4ED8]">
            <Wallet className="h-5 w-5" />
          </div>
        </div>
        <p className="mt-2 text-[11px] font-medium text-slate-400">
          إجمالي الفواتير والمستحقات المسجلة
        </p>
      </div>

      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-slate-500">
              نسبة التحصيل
            </p>
            <p dir="ltr" className="text-right text-2xl font-bold text-[#1D4ED8]">
              {safeRate.toFixed(1)}%
            </p>
          </div>
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <Percent className="h-5 w-5" />
          </div>
        </div>
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-[#1D4ED8] transition-all duration-300"
            style={{ width: `${safeRate}%` }}
          />
        </div>
      </div>
    </div>
  );
}
