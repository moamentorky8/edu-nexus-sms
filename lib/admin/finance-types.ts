export type TuitionPaymentStatus = "Paid" | "Partial" | "Pending" | "Overdue";

export interface TuitionPaymentRow {
  id: string;
  student_id: string;
  student_name: string;
  student_class_label: string | null;
  academic_year: string;
  fee_type: string;
  total_amount: number;
  paid_amount: number;
  remaining_amount: number;
  status: TuitionPaymentStatus;
  payment_method: string;
  payment_date: string;
  notes: string | null;
  created_at: string | null;
}

export interface FinanceStudentOption {
  id: string;
  full_name: string;
  class_label: string | null;
}

export const TUITION_FEE_TYPES = [
  "Tuition",
  "Bus",
  "Books",
  "Uniform",
  "Activities",
  "Registration",
] as const;

export const TUITION_PAYMENT_METHODS = [
  "Cash",
  "Bank Transfer",
  "Card",
  "InstaPay",
  "Vodafone Cash",
] as const;

export const DEFAULT_ACADEMIC_YEAR_OPTIONS = [
  "2024-2025",
  "2025-2026",
  "2026-2027",
] as const;

export function normalizeTuitionStatus(
  rawStatus: string | null | undefined,
  totalAmount: number,
  paidAmount: number
): TuitionPaymentStatus {
  if (paidAmount >= totalAmount && totalAmount > 0) {
    return "Paid";
  }
  if (paidAmount > 0 && paidAmount < totalAmount) {
    return "Partial";
  }
  if (rawStatus === "Overdue") {
    return "Overdue";
  }
  return "Pending";
}
