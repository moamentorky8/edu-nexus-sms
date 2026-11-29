"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  Pencil,
  Plus,
  Search,
  Trash2,
  Wallet,
  X,
} from "lucide-react";
import { deleteTuitionPaymentAction } from "@/app/admin/finance/actions";
import { ConfirmDeleteModal } from "@/components/admin/academics/ConfirmDeleteModal";
import { FinanceCharts } from "@/components/admin/finance/FinanceCharts";
import { FinanceKpiCards } from "@/components/admin/finance/FinanceKpiCards";
import { PaymentFormModal } from "@/components/admin/finance/PaymentFormModal";
import {
  TUITION_PAYMENT_METHODS,
  type FinanceStudentOption,
  type TuitionPaymentRow,
  type TuitionPaymentStatus,
} from "@/lib/admin/finance-types";

interface FinanceDashboardClientProps {
  payments: TuitionPaymentRow[];
  students: FinanceStudentOption[];
  academicYears: string[];
}

const STATUS_BADGE_MAP: Record<
  TuitionPaymentStatus,
  { label: string; className: string }
> = {
  Paid: {
    label: "Paid • مدفوع",
    className: "border-emerald-200 bg-emerald-50 text-emerald-700",
  },
  Partial: {
    label: "Partial • جزئي",
    className: "border-blue-200 bg-blue-50 text-[#1D4ED8]",
  },
  Pending: {
    label: "Pending • معلق",
    className: "border-amber-200 bg-amber-50 text-amber-800",
  },
  Overdue: {
    label: "Overdue • متأخر",
    className: "border-rose-200 bg-rose-50 text-rose-700",
  },
};

export function FinanceDashboardClient({
  payments,
  students,
  academicYears,
}: FinanceDashboardClientProps) {
  const router = useRouter();
  const [selectedYear, setSelectedYear] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<
    "all" | TuitionPaymentStatus
  >("all");
  const [methodFilter, setMethodFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPayment, setEditingPayment] =
    useState<TuitionPaymentRow | null>(null);
  const [pendingDelete, setPendingDelete] = useState<{
    id: string;
    label: string;
  } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(null), 4500);
    return () => clearTimeout(timer);
  }, [feedback]);

  const yearFilteredPayments = useMemo(() => {
    if (selectedYear === "all") return payments;
    return payments.filter((p) => p.academic_year === selectedYear);
  }, [payments, selectedYear]);

  const kpis = useMemo(() => {
    const totalCollected = yearFilteredPayments.reduce(
      (sum, row) => sum + row.paid_amount,
      0
    );
    const totalRemaining = yearFilteredPayments.reduce(
      (sum, row) => sum + row.remaining_amount,
      0
    );
    const totalExpected = yearFilteredPayments.reduce(
      (sum, row) => sum + row.total_amount,
      0
    );
    const collectionRate =
      totalExpected > 0 ? (totalCollected / totalExpected) * 100 : 0;

    return {
      totalCollected,
      totalRemaining,
      totalExpected,
      collectionRate,
    };
  }, [yearFilteredPayments]);

  const tablePayments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return yearFilteredPayments.filter((row) => {
      if (statusFilter !== "all" && row.status !== statusFilter) return false;
      if (methodFilter !== "all" && row.payment_method !== methodFilter) {
        return false;
      }
      if (q.length > 0) {
        const hitStudent = row.student_name.toLowerCase().includes(q);
        const hitFee = row.fee_type.toLowerCase().includes(q);
        const hitMethod = row.payment_method.toLowerCase().includes(q);
        const hitNotes = (row.notes ?? "").toLowerCase().includes(q);
        if (!hitStudent && !hitFee && !hitMethod && !hitNotes) return false;
      }
      return true;
    });
  }, [yearFilteredPayments, statusFilter, methodFilter, searchQuery]);

  const availableMethods = useMemo(() => {
    const set = new Set<string>(TUITION_PAYMENT_METHODS);
    for (const row of payments) {
      if (row.payment_method) set.add(row.payment_method);
    }
    return Array.from(set);
  }, [payments]);

  function openCreateModal() {
    setEditingPayment(null);
    setIsModalOpen(true);
  }

  function openEditModal(payment: TuitionPaymentRow) {
    setEditingPayment(payment);
    setIsModalOpen(true);
  }

  function handleSaved(mode: "create" | "edit") {
    setIsModalOpen(false);
    setEditingPayment(null);
    setFeedback({
      type: "success",
      message:
        mode === "create"
          ? "تم تسجيل الفاتورة والدفعة بنجاح"
          : "تم تحديث بيانات الدفع بنجاح",
    });
    router.refresh();
  }

  async function handleConfirmDelete() {
    if (!pendingDelete) return;
    setIsDeleting(true);
    try {
      const result = await deleteTuitionPaymentAction(pendingDelete.id);
      if (!result.ok) {
        setFeedback({ type: "error", message: result.error });
        return;
      }
      setFeedback({
        type: "success",
        message: `تم حذف سجل "${pendingDelete.label}" بنجاح`,
      });
      setPendingDelete(null);
      router.refresh();
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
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

      <div className="flex flex-col gap-4 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-[#1D4ED8]">
            <Wallet className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              المالية والمصاريف الدراسية
            </h2>
            <p className="text-sm text-slate-500">
              متابعة التحصيل، الإيرادات المتوقعة، وتسجيل مدفوعات الطلاب
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            aria-label="تصفية حسب السنة الدراسية"
            className="h-10 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 text-xs font-bold text-slate-800 outline-none focus:border-[#1D4ED8]"
          >
            <option value="all">كل السنوات (All Years)</option>
            {academicYears.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#1D4ED8] px-4 text-xs font-bold text-white shadow-sm transition hover:bg-[#1E40AF]"
          >
            <Plus className="h-4 w-4" />
            <span>تسجيل دفعة / إضافة فاتورة</span>
          </button>
        </div>
      </div>

      <FinanceKpiCards
        totalCollected={kpis.totalCollected}
        totalRemaining={kpis.totalRemaining}
        totalExpected={kpis.totalExpected}
        collectionRate={kpis.collectionRate}
        selectedYearLabel={
          selectedYear === "all" ? "كل السنوات" : selectedYear
        }
      />

      <FinanceCharts
        payments={payments}
        academicYears={academicYears}
        selectedYear={selectedYear}
      />

      <div className="space-y-4 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-2">
            <CreditCard className="h-4 w-4 text-[#1D4ED8]" />
            <h3 className="text-base font-bold text-slate-900">
              سجل المدفوعات والفواتير
            </h3>
            <span className="rounded-lg bg-[#F8FAFC] px-2.5 py-0.5 text-xs font-bold text-slate-600">
              {tablePayments.length}
            </span>
          </div>

          <div className="grid gap-2 sm:grid-cols-3 lg:flex lg:items-center">
            <div className="relative sm:col-span-3 lg:w-64">
              <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="بحث باسم الطالب أو النوع..."
                className="h-9 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] pl-3 pr-9 text-xs text-slate-900 outline-none focus:border-[#1D4ED8] focus:bg-white"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(
                  e.target.value as "all" | TuitionPaymentStatus
                )
              }
              className="h-9 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-xs font-semibold text-slate-700 outline-none focus:border-[#1D4ED8]"
            >
              <option value="all">كل الحالات</option>
              <option value="Paid">Paid (مدفوع)</option>
              <option value="Partial">Partial (جزئي)</option>
              <option value="Pending">Pending (معلق)</option>
              <option value="Overdue">Overdue (متأخر)</option>
            </select>

            <select
              value={methodFilter}
              onChange={(e) => setMethodFilter(e.target.value)}
              className="h-9 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-xs font-semibold text-slate-700 outline-none focus:border-[#1D4ED8]"
            >
              <option value="all">كل طرق الدفع</option>
              {availableMethods.map((method) => (
                <option key={method} value={method}>
                  {method}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-[#E2E8F0]">
          <table className="w-full min-w-[960px] text-right text-sm">
            <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs font-bold text-slate-500">
              <tr>
                <th className="px-4 py-3">الطالب</th>
                <th className="px-4 py-3">السنة</th>
                <th className="px-4 py-3">نوع الرسوم</th>
                <th className="px-4 py-3">الإجمالي</th>
                <th className="px-4 py-3">المدفوع</th>
                <th className="px-4 py-3">المتبقي</th>
                <th className="px-4 py-3">الحالة</th>
                <th className="px-4 py-3">طريقة الدفع</th>
                <th className="px-4 py-3">التاريخ</th>
                <th className="px-4 py-3 text-left">الإجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] bg-white">
              {tablePayments.length === 0 ? (
                <tr>
                  <td
                    colSpan={10}
                    className="px-4 py-10 text-center text-sm text-slate-500"
                  >
                    لا توجد سجلات مدفوعات مطابقة للبحث أو الفلترة الحالية.
                  </td>
                </tr>
              ) : (
                tablePayments.map((row) => {
                  const statusCfg = STATUS_BADGE_MAP[row.status];
                  return (
                    <tr key={row.id} className="hover:bg-[#F8FAFC]/70">
                      <td className="px-4 py-3">
                        <p className="font-bold text-slate-900">
                          {row.student_name}
                        </p>
                        {row.student_class_label && (
                          <p
                            dir="ltr"
                            className="text-right text-[11px] font-medium text-slate-500"
                          >
                            {row.student_class_label}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          dir="ltr"
                          className="inline-block rounded-md bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-700"
                        >
                          {row.academic_year}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-800">
                        {row.fee_type}
                      </td>
                      <td dir="ltr" className="px-4 py-3 text-right font-bold text-slate-900">
                        {row.total_amount.toLocaleString("en-US")} ج.م
                      </td>
                      <td dir="ltr" className="px-4 py-3 text-right font-bold text-emerald-700">
                        {row.paid_amount.toLocaleString("en-US")} ج.م
                      </td>
                      <td dir="ltr" className="px-4 py-3 text-right font-bold text-amber-700">
                        {row.remaining_amount.toLocaleString("en-US")} ج.م
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-lg border px-2.5 py-0.5 text-xs font-bold ${statusCfg.className}`}
                        >
                          {statusCfg.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold text-slate-700">
                        {row.payment_method}
                      </td>
                      <td
                        dir="ltr"
                        className="px-4 py-3 text-right text-xs font-medium text-slate-600"
                      >
                        {row.payment_date}
                      </td>
                      <td className="px-4 py-3 text-left">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(row)}
                            className="inline-flex items-center gap-1 rounded-xl border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-[#1D4ED8]"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            <span>تحديث</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setPendingDelete({
                                id: row.id,
                                label: `${row.student_name} - ${row.fee_type}`,
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-xl border border-[#E2E8F0] bg-white px-2.5 py-1.5 text-xs font-semibold text-rose-600 transition hover:border-rose-200 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>حذف</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <PaymentFormModal
        isOpen={isModalOpen}
        editingPayment={editingPayment}
        students={students}
        academicYears={academicYears}
        defaultYear={selectedYear}
        onClose={() => {
          setIsModalOpen(false);
          setEditingPayment(null);
        }}
        onSaved={handleSaved}
      />

      <ConfirmDeleteModal
        isOpen={pendingDelete !== null}
        title="تأكيد حذف الفاتورة"
        description={
          pendingDelete
            ? `هل أنت متأكد من حذف سجل الدفع "${pendingDelete.label}"؟`
            : ""
        }
        isDeleting={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => !isDeleting && setPendingDelete(null)}
      />
    </div>
  );
}
