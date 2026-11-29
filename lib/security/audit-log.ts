import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { logServerError } from "@/lib/security/logger";
import type { Json } from "@/types/database";

export interface AuditLogEntry {
  id: string;
  actor_id: string | null;
  actor_email: string | null;
  action: string;
  target_user_id: string | null;
  target_email: string | null;
  details: Record<string, unknown> | null;
  created_at: string;
}

function isAuditLogsTableMissing(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const err = error as { code?: string; message?: string };
  if (err.code === "PGRST205" || err.code === "42P01") return true;
  return typeof err.message === "string" && err.message.includes("audit_logs");
}

export async function recordAuditLog(entry: {
  actorId: string | null;
  actorEmail: string | null;
  action: string;
  targetUserId?: string | null;
  targetEmail?: string | null;
  details?: Record<string, unknown> | null;
}): Promise<void> {
  try {
    const supabaseAdmin = createAdminClient();
    const { error } = await supabaseAdmin.from("audit_logs").insert({
      actor_id: entry.actorId,
      actor_email: entry.actorEmail,
      action: entry.action,
      target_user_id: entry.targetUserId ?? null,
      target_email: entry.targetEmail ?? null,
      details: (entry.details ?? null) as Json | null,
    });

    if (error && !isAuditLogsTableMissing(error)) {
      logServerError("auditLog.insert", error, { action: entry.action });
    }
  } catch (error) {
    logServerError("auditLog.unexpected", error, { action: entry.action });
  }
}

export async function fetchAuditLogs(): Promise<{
  available: boolean;
  logs: AuditLogEntry[];
}> {
  const supabaseAdmin = createAdminClient();
  const { data, error } = await supabaseAdmin
    .from("audit_logs")
    .select(
      "id, actor_id, actor_email, action, target_user_id, target_email, details, created_at"
    )
    .order("created_at", { ascending: false })
    .limit(500);

  if (error) {
    if (isAuditLogsTableMissing(error)) {
      return { available: false, logs: [] };
    }
    logServerError("auditLog.fetch", error);
    return { available: true, logs: [] };
  }

  const logs: AuditLogEntry[] = (data ?? []).map((row) => ({
    id: row.id,
    actor_id: row.actor_id,
    actor_email: row.actor_email,
    action: row.action,
    target_user_id: row.target_user_id,
    target_email: row.target_email,
    details:
      row.details && typeof row.details === "object" && !Array.isArray(row.details)
        ? (row.details as Record<string, unknown>)
        : null,
    created_at: row.created_at ?? new Date().toISOString(),
  }));

  return { available: true, logs };
}
