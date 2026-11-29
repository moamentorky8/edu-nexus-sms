import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { logServerError } from "@/lib/security/logger";
import {
  DEFAULT_ACADEMIC_YEAR_OPTIONS,
  normalizeTuitionStatus,
  type FinanceStudentOption,
  type TuitionPaymentRow,
} from "@/lib/admin/finance-types";

function unwrapRel<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

export async function fetchFinanceDashboardData(): Promise<{
  payments: TuitionPaymentRow[];
  students: FinanceStudentOption[];
  academicYears: string[];
}> {
  const supabaseAdmin = createAdminClient();

  const [paymentsRes, studentsRes, yearsRes] = await Promise.all([
    supabaseAdmin
      .from("tuition_payments")
      .select(
        "id, student_id, academic_year, fee_type, total_amount, paid_amount, remaining_amount, status, payment_method, payment_date, notes, created_at"
      )
      .order("payment_date", { ascending: false })
      .order("created_at", { ascending: false }),
    supabaseAdmin
      .from("profiles")
      .select("id, full_name, classes(name, grades(name))")
      .eq("role", "student")
      .order("full_name", { ascending: true }),
    supabaseAdmin
      .from("academic_years")
      .select("name")
      .order("name", { ascending: true }),
  ]);

  if (paymentsRes.error) {
    logServerError("adminFinance.paymentsFetch", paymentsRes.error);
  }
  if (studentsRes.error) {
    logServerError("adminFinance.studentsFetch", studentsRes.error);
  }
  if (yearsRes.error) {
    logServerError("adminFinance.yearsFetch", yearsRes.error);
  }

  const studentMap = new Map<string, FinanceStudentOption>();
  const students: FinanceStudentOption[] = (studentsRes.data ?? []).map(
    (student) => {
      const classRel = unwrapRel(student.classes);
      const gradeRel = unwrapRel(classRel?.grades);
      const classLabel = classRel?.name
        ? gradeRel?.name
          ? `${gradeRel.name} — ${classRel.name}`
          : classRel.name
        : null;
      const option: FinanceStudentOption = {
        id: student.id,
        full_name: student.full_name,
        class_label: classLabel,
      };
      studentMap.set(student.id, option);
      return option;
    }
  );

  const payments: TuitionPaymentRow[] = (paymentsRes.data ?? []).map((row) => {
    const totalAmount = Number(row.total_amount ?? 0);
    const paidAmount = Number(row.paid_amount ?? 0);
    const remainingAmount =
      row.remaining_amount !== null && row.remaining_amount !== undefined
        ? Number(row.remaining_amount)
        : Math.max(0, Number((totalAmount - paidAmount).toFixed(2)));
    const studentInfo = studentMap.get(row.student_id);

    return {
      id: row.id,
      student_id: row.student_id,
      student_name: studentInfo?.full_name ?? "طالب غير معروف",
      student_class_label: studentInfo?.class_label ?? null,
      academic_year: row.academic_year,
      fee_type: row.fee_type ?? "Tuition",
      total_amount: totalAmount,
      paid_amount: paidAmount,
      remaining_amount: remainingAmount,
      status: normalizeTuitionStatus(row.status, totalAmount, paidAmount),
      payment_method: row.payment_method ?? "Cash",
      payment_date:
        row.payment_date ??
        row.created_at?.slice(0, 10) ??
        new Date().toISOString().slice(0, 10),
      notes: row.notes ?? null,
      created_at: row.created_at ?? null,
    };
  });

  const yearSet = new Set<string>(DEFAULT_ACADEMIC_YEAR_OPTIONS);
  for (const row of yearsRes.data ?? []) {
    if (row.name) {
      yearSet.add(row.name.replace("/", "-"));
    }
  }
  for (const payment of payments) {
    if (payment.academic_year) {
      yearSet.add(payment.academic_year);
    }
  }

  const academicYears = Array.from(yearSet).sort((a, b) =>
    a.localeCompare(b, "en", { numeric: true })
  );

  return { payments, students, academicYears };
}
