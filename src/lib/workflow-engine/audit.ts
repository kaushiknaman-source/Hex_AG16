import { supabaseAdmin } from "@/lib/supabase/server";

export async function writeAuditLog(params: {
  actorId: string;
  action: string;
  entityType: string;
  entityId: string;
  before?: unknown;
  after?: unknown;
}) {
  const { error } = await supabaseAdmin().from("audit_logs").insert({
    actor_id: params.actorId,
    action: params.action,
    entity_type: params.entityType,
    entity_id: params.entityId,
    before: params.before ?? null,
    after: params.after ?? null,
  });
  // Audit logging must never break the primary flow — log and continue.
  if (error) console.error("[audit_logs insert failed]", error.message);
}
