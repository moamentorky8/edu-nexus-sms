import { requireAdminOrRedirect } from "@/lib/security/admin-guard";
import { fetchFinanceDashboardData } from "@/lib/admin/finance-queries";
import { FinanceDashboardClient } from "@/components/admin/finance/FinanceDashboardClient";

export const dynamic = "force-dynamic";

export default async function AdminPaymentsPage() {
  await requireAdminOrRedirect();
  const { payments, students, academicYears } =
    await fetchFinanceDashboardData();

  return (
    <FinanceDashboardClient
      payments={payments}
      students={students}
      academicYears={academicYears}
    />
  );
}
