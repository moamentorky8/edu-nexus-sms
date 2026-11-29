"use client";

import { useEffect, useMemo, useState } from "react";
import { BarChart3, CalendarRange, TrendingUp } from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { TuitionPaymentRow } from "@/lib/admin/finance-types";

interface FinanceChartsProps {
  payments: TuitionPaymentRow[];
  academicYears: string[];
  selectedYear: string;
}

interface ChartDatum {
  label: string;
  collected: number;
  remaining: number;
  total: number;
  collectionRate: number;
}

const MONTH_LABELS: ReadonlyArray<{ key: string; label: string }> = [
  { key: "01", label: "يناير" },
  { key: "02", label: "فبراير" },
  { key: "03", label: "مارس" },
  { key: "04", label: "أبريل" },
  { key: "05", label: "مايو" },
  { key: "06", label: "يونيو" },
  { key: "07", label: "يوليو" },
  { key: "08", label: "أغسطس" },
  { key: "09", label: "سبتمبر" },
  { key: "10", label: "أكتوبر" },
  { key: "11", label: "نوفمبر" },
  { key: "12", label: "ديسمبر" },
];

function formatCompactEgp(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(0)}k`;
  return String(value);
}

function CustomFinanceTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ payload?: ChartDatum }>;
  label?: string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const datum = payload[0]?.payload;
  if (!datum) return null;

  return (
    <div
      dir="rtl"
      className="min-w-[210px] rounded-xl border border-[#E2E8F0] bg-white p-3.5 text-xs shadow-lg"
    >
      <p dir="ltr" className="mb-2 border-b border-slate-100 pb-1.5 text-left font-bold text-slate-900">
        {label}
      </p>
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-4">
          <span className="font-semibold text-emerald-700">المحصّل:</span>
          <span dir="ltr" className="font-bold text-emerald-700">
            {datum.collected.toLocaleString("en-US")} ج.م
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="font-semibold text-amber-700">المتبقي:</span>
          <span dir="ltr" className="font-bold text-amber-700">
            {datum.remaining.toLocaleString("en-US")} ج.م
          </span>
        </div>
        <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-1.5">
          <span className="font-semibold text-slate-600">الإجمالي:</span>
          <span dir="ltr" className="font-bold text-slate-900">
            {datum.total.toLocaleString("en-US")} ج.م
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="font-semibold text-[#1D4ED8]">نسبة التحصيل:</span>
          <span dir="ltr" className="font-bold text-[#1D4ED8]">
            {datum.collectionRate.toFixed(1)}%
          </span>
        </div>
      </div>
    </div>
  );
}

export function FinanceCharts({
  payments,
  academicYears,
  selectedYear,
}: FinanceChartsProps) {
  const [mounted, setMounted] = useState(false);
  const [viewMode, setViewMode] = useState<"yearly" | "monthly">("yearly");
  const [chartType, setChartType] = useState<"bar" | "area">("bar");

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (selectedYear !== "all") {
      setViewMode("monthly");
    } else {
      setViewMode("yearly");
    }
  }, [selectedYear]);

  const yearlyData = useMemo<ChartDatum[]>(() => {
    const yearKeys = Array.from(
      new Set([
        ...academicYears,
        ...payments.map((p) => p.academic_year).filter(Boolean),
      ])
    ).sort((a, b) => a.localeCompare(b, "en", { numeric: true }));

    return yearKeys.map((year) => {
      const yearPayments = payments.filter((p) => p.academic_year === year);
      const collected = yearPayments.reduce((s, p) => s + p.paid_amount, 0);
      const remaining = yearPayments.reduce(
        (s, p) => s + p.remaining_amount,
        0
      );
      const total = yearPayments.reduce((s, p) => s + p.total_amount, 0);
      const collectionRate = total > 0 ? (collected / total) * 100 : 0;

      return {
        label: year,
        collected: Number(collected.toFixed(2)),
        remaining: Number(remaining.toFixed(2)),
        total: Number(total.toFixed(2)),
        collectionRate,
      };
    });
  }, [payments, academicYears]);

  const activeMonthlyYear =
    selectedYear !== "all"
      ? selectedYear
      : (academicYears[academicYears.length - 1] ?? "2026-2027");

  const monthlyData = useMemo<ChartDatum[]>(() => {
    const sourcePayments =
      selectedYear !== "all"
        ? payments.filter((p) => p.academic_year === selectedYear)
        : payments;

    return MONTH_LABELS.map(({ key, label }) => {
      const monthPayments = sourcePayments.filter((p) => {
        const monthPart = p.payment_date?.slice(5, 7);
        return monthPart === key;
      });
      const collected = monthPayments.reduce((s, p) => s + p.paid_amount, 0);
      const remaining = monthPayments.reduce(
        (s, p) => s + p.remaining_amount,
        0
      );
      const total = monthPayments.reduce((s, p) => s + p.total_amount, 0);
      const collectionRate = total > 0 ? (collected / total) * 100 : 0;

      return {
        label,
        collected: Number(collected.toFixed(2)),
        remaining: Number(remaining.toFixed(2)),
        total: Number(total.toFixed(2)),
        collectionRate,
      };
    });
  }, [payments, selectedYear]);

  const activeData = viewMode === "yearly" ? yearlyData : monthlyData;

  return (
    <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-5 flex flex-col gap-3 border-b border-[#E2E8F0] pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-base font-bold text-slate-900">
            {viewMode === "yearly"
              ? "مقارنة التحصيل والمتبقي حسب السنة الدراسية"
              : `التحليل الشهري للإيرادات (${
                  selectedYear !== "all" ? activeMonthlyYear : "كل السنوات"
                })`}
          </h3>
          <p className="text-xs text-slate-500">
            مرر المؤشر على الرسم البياني لعرض القيم الدقيقة ونسبة التحصيل
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-1">
            <button
              type="button"
              onClick={() => setViewMode("yearly")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                viewMode === "yearly"
                  ? "bg-[#1D4ED8] text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <CalendarRange className="h-3.5 w-3.5" />
              <span>سنوي</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("monthly")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                viewMode === "monthly"
                  ? "bg-[#1D4ED8] text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <TrendingUp className="h-3.5 w-3.5" />
              <span>شهري</span>
            </button>
          </div>

          <div className="inline-flex rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-1">
            <button
              type="button"
              onClick={() => setChartType("bar")}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
                chartType === "bar"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-500 hover:text-slate-900"
              }`}
            >
              <BarChart3 className="h-3.5 w-3.5" />
              <span>أعمدة</span>
            </button>
            <button
              type="button"
              onClick={() => setChartType("area")}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
                chartType === "area"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-500 hover:text-slate-900"
              }`}
            >
              <TrendingUp className="h-3.5 w-3.5" />
              <span>مساحي</span>
            </button>
          </div>
        </div>
      </div>

      <div className="h-80 w-full min-w-0" dir="ltr">
        {!mounted ? (
          <div className="flex h-full items-center justify-center rounded-xl bg-[#F8FAFC] text-xs font-semibold text-slate-400">
            جاري تحميل الرسم البياني...
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            {chartType === "bar" ? (
              <BarChart
                data={activeData}
                margin={{ top: 10, right: 16, left: 8, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis
                  dataKey="label"
                  tick={{ fill: "#475569", fontSize: 12, fontWeight: 600 }}
                  axisLine={{ stroke: "#CBD5E1" }}
                />
                <YAxis
                  tickFormatter={formatCompactEgp}
                  tick={{ fill: "#64748B", fontSize: 11 }}
                  axisLine={{ stroke: "#CBD5E1" }}
                />
                <Tooltip content={<CustomFinanceTooltip />} />
                <Legend
                  wrapperStyle={{ fontSize: "12px", fontWeight: 600 }}
                />
                <Bar
                  dataKey="collected"
                  name="المحصّل (Paid)"
                  fill="#10B981"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={48}
                />
                <Bar
                  dataKey="remaining"
                  name="المتبقي (Remaining)"
                  fill="#F59E0B"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={48}
                />
              </BarChart>
            ) : (
              <AreaChart
                data={activeData}
                margin={{ top: 10, right: 16, left: 8, bottom: 8 }}
              >
                <defs>
                  <linearGradient id="collectedGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="remainingGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#F59E0B" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#F59E0B" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis
                  dataKey="label"
                  tick={{ fill: "#475569", fontSize: 12, fontWeight: 600 }}
                  axisLine={{ stroke: "#CBD5E1" }}
                />
                <YAxis
                  tickFormatter={formatCompactEgp}
                  tick={{ fill: "#64748B", fontSize: 11 }}
                  axisLine={{ stroke: "#CBD5E1" }}
                />
                <Tooltip content={<CustomFinanceTooltip />} />
                <Legend
                  wrapperStyle={{ fontSize: "12px", fontWeight: 600 }}
                />
                <Area
                  type="monotone"
                  dataKey="collected"
                  name="المحصّل (Paid)"
                  stroke="#10B981"
                  strokeWidth={2.5}
                  fill="url(#collectedGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="remaining"
                  name="المتبقي (Remaining)"
                  stroke="#F59E0B"
                  strokeWidth={2.5}
                  fill="url(#remainingGrad)"
                />
              </AreaChart>
            )}
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
