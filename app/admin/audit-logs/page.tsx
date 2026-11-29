import { requireAdminOrRedirect } from "@/lib/security/admin-guard";
import { fetchAuditLogs } from "@/lib/security/audit-log";
import { AuditLogsClient } from "@/components/admin/AuditLogsClient";

export const dynamic = "force-dynamic";

export default async function AdminAuditLogsPage() {
  await requireAdminOrRedirect();
  const { logs, available } = await fetchAuditLogs();

  return <AuditLogsClient logs={logs} auditLogsAvailable={available} />;
}
