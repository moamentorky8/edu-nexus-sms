"use client";

import { useEffect, useState, type FormEvent } from "react";
import { AlertCircle, Loader2, Save, Wallet, X } from "lucide-react";
import { upsertTuitionPaymentAction } from "@/app/admin/finance/actions";
import {
  TUITION_FEE_TYPES,
  TUITION_PAYMENT_METHODS,
  normalizeTuitionStatus,
  type FinanceStudentOption,
  type TuitionPaymentRow,
  type TuitionPaymentStatus,
} from "@/lib/admin/finance-types";

interface PaymentFormModalProps {
  isOpen: boolean;
  editingPayment: TuitionPaymentRow | null;
  students: FinanceStudentOption[];
  academicYears: string[];
  defaultYear: string;
  onClose: () => void;
  onSaved: (mode: "create" | "edit") => void;
}

export function PaymentFormModal({
  isOpen,
  editingPayment,
  students,
  academicYears,
  defaultYear,
  onClose,
  onSaved,
}: PaymentFormModalProps) {
  const [studentId, setStudentId] = useState("");
  const [academicYear, setAcademicYear] = useState("");
  const [feeType, setFeeType] = useState("Tuition");
  const [totalAmount, setTotalAmount] = useState("");
  const [paidAmount, setPaidAmount] = useState("0");
  const [zeroStatus, setZeroStatus] = useState<"Pending" | "Overdue">(
    "Pending"
  );
  const [paymentMethod, setPaymentMethod] = useState("Cash");
  const [paymentDate, setPaymentDate] = useState("");
  const [notes, setNotes] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isEditMode = editingPayment !== null;

  useEffect(() => {
    if (!isOpen) return;
    setErrorMessage(null);
    if (editingPayment) {
      setStudentId(editingPayment.student_id);
      setAcademicYear(editingPayment.academic_year);
      setFeeType(editingPayment.fee_type);
      setTotalAmount(String(editingPayment.total_amount));
      setPaidAmount(String(editingPayment.paid_amount));
      setZeroStatus(
        editingPayment.status === "Overdue" ? "Overdue" : "Pending"
      );
      setPaymentMethod(editingPayment.payment_method);
      setPaymentDate(editingPayment.payment_date);
      setNotes(editingPayment.notes ?? "");
    } else {
      setStudentId(students[0]?.id ?? "");
      setAcademicYear(
        defaultYear !== "all"
          ? defaultYear
          : (academicYears[academicYears.length - 1] ?? "2026-2027")
      );
      setFeeType("Tuition");
      setTotalAmount("");
      setPaidAmount("0");
      setZeroStatus("Pending");
      setPaymentMethod("Cash");
      setPaymentDate(new Date().toISOString().slice(0, 10));
      setNotes("");
    }
  }, [isOpen, editingPayment, students, academicYears, defaultYear]);

  if (!isOpen) return null;

  const parsedTotal = Number(totalAmount || 0);
  const parsedPaid = Number(paidAmount || 0);
  const safeTotal = Number.isFinite(parsedTotal) ? Math.max(0, parsedTotal) : 0;
  const safePaid = Number.isFinite(parsedPaid) ? Math.max(0, parsedPaid) : 0;
  const previewRemaining = Math.max(0, safeTotal - safePaid);
  const previewStatus: TuitionPaymentStatus = normalizeTuitionStatus(
    zeroStatus,
    safeTotal,
    safePaid
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const result = await upsertTuitionPaymentAction({
        id: editingPayment?.id ?? null,
        student_id: studentId,
        academic_year: academicYear,
        fee_type: feeType,
        total_amount: safeTotal,
        paid_amount: safePaid,
        status: previewStatus,
        payment_method: paymentMethod,
        payment_date: paymentDate,
        notes: notes.trim() ? notes : null,
      });

      if (!result.ok) {
        setErrorMessage(result.error);
        return;
      }

      onSaved(isEditMode ? "edit" : "create");
    } catch {
      setErrorMessage("حدث خطأ غير متوقع، يرجى المحاولة لاحقاً");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
    >
      <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#E2E8F0] bg-white shadow-xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#E2E8F0] bg-white px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-[#1D4ED8]">
              <Wallet className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                {isEditMode
                  ? "تحديث دفعة / تعديل فاتورة"
                  : "تسجيل دفعة / إضافة فاتورة جديدة"}
              </h3>
              <p className="text-xs text-slate-500">
                يتم احتساب المتبقي وتحديث حالة السداد تلقائياً
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">
              الطالب
            </label>
            <select
              required
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-sm text-slate-900 outline-none focus:border-[#1D4ED8] focus:bg-white"
            >
              <option value="">اختر الطالب...</option>
              {students.map((student) => (
                <option key={student.id} value={student.id}>
                  {student.full_name}
                  {student.class_label ? ` (${student.class_label})` : ""}
                </option>
              ))}
            </select>
            {students.length === 0 && (
              <p className="text-[11px] font-semibold text-amber-700">
                لا يوجد حسابات طلاب مسجلة بعد. أضف طالب أولاً من صفحة المستخدمين.
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700">
                السنة الدراسية
              </label>
              <select
                required
                dir="ltr"
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-left text-sm font-semibold text-slate-900 outline-none focus:border-[#1D4ED8] focus:bg-white"
              >
                {academicYears.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700">
                نوع الرسوم (Fee Type)
              </label>
              <select
                required
                value={feeType}
                onChange={(e) => setFeeType(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-sm text-slate-900 outline-none focus:border-[#1D4ED8] focus:bg-white"
              >
                {TUITION_FEE_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700">
                إجمالي المبلغ (Total Amount)
              </label>
              <input
                type="number"
                dir="ltr"
                required
                min={1}
                step="0.01"
                value={totalAmount}
                onChange={(e) => setTotalAmount(e.target.value)}
                placeholder="25000"
                className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 text-left text-sm font-semibold text-slate-900 outline-none focus:border-[#1D4ED8] focus:bg-white"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold text-slate-700">
                  المبلغ المدفوع (Paid Amount)
                </label>
                {safeTotal > 0 && (
                  <button
                    type="button"
                    onClick={() => setPaidAmount(String(safeTotal))}
                    className="text-[11px] font-bold text-[#1D4ED8] hover:underline"
                  >
                    سداد كامل
                  </button>
                )}
              </div>
              <input
                type="number"
                dir="ltr"
                required
                min={0}
                step="0.01"
                value={paidAmount}
                onChange={(e) => setPaidAmount(e.target.value)}
                placeholder="0"
                className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 text-left text-sm font-semibold text-slate-900 outline-none focus:border-[#1D4ED8] focus:bg-white"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-xs">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-slate-500">المتبقي:</span>
              <span dir="ltr" className="font-bold text-slate-900">
                {previewRemaining.toLocaleString("en-US")} ج.م
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-slate-500">الحالة:</span>
              <span
                className={`rounded-lg px-2.5 py-0.5 font-bold ${
                  previewStatus === "Paid"
                    ? "bg-emerald-50 text-emerald-700"
                    : previewStatus === "Partial"
                      ? "bg-blue-50 text-[#1D4ED8]"
                      : previewStatus === "Overdue"
                        ? "bg-rose-50 text-rose-700"
                        : "bg-amber-50 text-amber-800"
                }`}
              >
                {previewStatus}
              </span>
            </div>
          </div>

          {safePaid === 0 && (
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700">
                تصنيف الحالة قبل الدفع
              </label>
              <select
                value={zeroStatus}
                onChange={(e) =>
                  setZeroStatus(e.target.value as "Pending" | "Overdue")
                }
                className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-sm text-slate-900 outline-none focus:border-[#1D4ED8] focus:bg-white"
              >
                <option value="Pending">Pending (قيد الانتظار)</option>
                <option value="Overdue">Overdue (متأخر عن السداد)</option>
              </select>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700">
                طريقة الدفع
              </label>
              <select
                required
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-sm text-slate-900 outline-none focus:border-[#1D4ED8] focus:bg-white"
              >
                {TUITION_PAYMENT_METHODS.map((method) => (
                  <option key={method} value={method}>
                    {method}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700">
                تاريخ الدفع / الفاتورة
              </label>
              <input
                type="date"
                dir="ltr"
                required
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-left text-sm text-slate-900 outline-none focus:border-[#1D4ED8] focus:bg-white"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">
              ملاحظات (اختياري)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="مثال: القسط الأول أو رقم الإيصال..."
              className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-sm text-slate-900 outline-none focus:border-[#1D4ED8] focus:bg-white"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-[#E2E8F0] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={isSubmitting || students.length === 0}
              className="inline-flex items-center gap-2 rounded-xl bg-[#1D4ED8] px-5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#1E40AF] disabled:opacity-60"
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              <span>{isEditMode ? "حفظ التحديث" : "تسجيل الفاتورة"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
