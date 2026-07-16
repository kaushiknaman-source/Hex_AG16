import { supabaseAdmin } from "@/lib/supabase/server";
import type { WorkflowStageDef, UserRole, CaseStatus } from "@/types";
import { writeAuditLog } from "./audit";
import { notifyRole, notifyUser } from "./notify";

/**
 * HEXAGON_AG16 Workflow Engine
 * ----------------------------
 * Every HR letter process (Confirmation, Probation Extension, Offer,
 * Appointment, Salary Review, Promotion, Transfer, Exit, Experience,
 * Relieving) is an *instance* of the same state machine:
 *
 *   workflow_types.stage_definition   -> ordered [{key, label, role}]
 *   workflow_cases.current_stage      -> pointer into that list
 *   workflow_stages                   -> append-only history of transitions
 *
 * Adding a brand-new letter type never touches this file: register a row
 * in `workflow_types` with its own stage list, add a template + a small
 * generator, and this engine drives it identically to Confirmation.
 */

export async function getWorkflowTypeByCode(code: string) {
  const { data, error } = await supabaseAdmin()
    .from("workflow_types")
    .select("*")
    .eq("code", code)
    .single();
  if (error || !data) throw new Error(`Unknown workflow type: ${code}`);
  return data as { id: string; code: string; stage_definition: WorkflowStageDef[] };
}

function nextStage(stages: WorkflowStageDef[], currentKey: string): WorkflowStageDef | null {
  const idx = stages.findIndex((s) => s.key === currentKey);
  if (idx === -1 || idx === stages.length - 1) return null;
  return stages[idx + 1];
}

/** Create a new case at stage[0], seed the stage history, notify the first assignee. */
export async function createCase(params: {
  workflowTypeCode: string;
  employeeId: string;
  initiatedBy: string;
  dueDate?: string;
  priority?: "low" | "medium" | "high";
  metadata?: Record<string, unknown>;
}) {
  const db = supabaseAdmin();
  const wfType = await getWorkflowTypeByCode(params.workflowTypeCode);
  const stages = wfType.stage_definition;
  const firstStage = stages[0];
  const secondStage = stages[1];
  // 'case_created' (stages[0]) is an instantaneous, already-complete event at
  // creation time — nobody needs to act on it. The case must immediately
  // point at the *next* real stage, or every screen that checks
  // `case.current_stage` (e.g. deciding whether to show the Manager Review
  // form) will never match, even though the timeline correctly shows that
  // stage as active.

  const { data: kase, error } = await db
    .from("workflow_cases")
    .insert({
      workflow_type_id: wfType.id,
      employee_id: params.employeeId,
      status: "in_progress" as CaseStatus,
      current_stage: secondStage ? secondStage.key : firstStage.key,
      priority: params.priority ?? "medium",
      initiated_by: params.initiatedBy,
      due_date: params.dueDate ?? null,
      metadata: params.metadata ?? {},
    })
    .select("*")
    .single();
  if (error) throw error;

  // Seed stage rows for the whole pipeline so the UI can render a full timeline immediately.
  const stageRows = stages.map((s, i) => ({
    workflow_case_id: kase.id,
    stage_key: s.key,
    assigned_role: s.role,
    status: i === 0 ? "completed" : i === 1 ? "in_progress" : "pending",
    started_at: i <= 1 ? new Date().toISOString() : null,
    completed_at: i === 0 ? new Date().toISOString() : null,
  }));
  const { error: stageErr } = await db.from("workflow_stages").insert(stageRows);
  if (stageErr) throw stageErr;

  await writeAuditLog({
    actorId: params.initiatedBy,
    action: "case_created",
    entityType: "workflow_cases",
    entityId: kase.id,
    after: kase,
  });

  if (secondStage) await notifyRole(secondStage.role, `New ${wfType.code} case ${kase.case_number} assigned`, kase.id);

  return kase;
}

/** Advance a case to the next stage in its workflow_type's pipeline. */
export async function advanceStage(params: {
  caseId: string;
  actorId: string;
  comments?: string;
  aiSummary?: string;
  markRejected?: boolean;
}) {
  const db = supabaseAdmin();
  const { data: kase, error } = await db.from("workflow_cases").select("*, workflow_type:workflow_types(*)").eq("id", params.caseId).single();
  if (error || !kase) throw new Error("Case not found.");

  const stages: WorkflowStageDef[] = (kase as any).workflow_type.stage_definition;
  const current = stages.find((s) => s.key === kase.current_stage)!;
  const upcoming = nextStage(stages, kase.current_stage);

  // Close out the current stage row
  await db
    .from("workflow_stages")
    .update({
      status: params.markRejected ? "rejected" : "completed",
      comments: params.comments ?? null,
      ai_summary: params.aiSummary ?? null,
      completed_at: new Date().toISOString(),
    })
    .eq("workflow_case_id", params.caseId)
    .eq("stage_key", current.key);

  if (params.markRejected) {
    await db.from("workflow_cases").update({ status: "rejected" }).eq("id", params.caseId);
    await writeAuditLog({ actorId: params.actorId, action: "stage_rejected", entityType: "workflow_cases", entityId: params.caseId, before: kase });
    return { ...kase, status: "rejected", current_stage: current.key };
  }

  if (!upcoming) {
    // Final stage reached
    await db.from("workflow_cases").update({ status: "completed", completed_at: new Date().toISOString() }).eq("id", params.caseId);
    await writeAuditLog({ actorId: params.actorId, action: "case_completed", entityType: "workflow_cases", entityId: params.caseId, before: kase });
    return { ...kase, status: "completed" };
  }

  await db.from("workflow_cases").update({ current_stage: upcoming.key }).eq("id", params.caseId);
  await db
    .from("workflow_stages")
    .update({ status: "in_progress", started_at: new Date().toISOString() })
    .eq("workflow_case_id", params.caseId)
    .eq("stage_key", upcoming.key);

  await writeAuditLog({
    actorId: params.actorId,
    action: "stage_advanced",
    entityType: "workflow_cases",
    entityId: params.caseId,
    before: { stage: current.key },
    after: { stage: upcoming.key },
  });

  await notifyRole(upcoming.role, `Case ${kase.case_number} is now awaiting ${upcoming.label}`, params.caseId);

  return { ...kase, current_stage: upcoming.key };
}

export async function getCaseWithDetails(caseId: string) {
  const db = supabaseAdmin();
  const { data, error } = await db
    .from("workflow_cases")
    .select(
      "*, employee:employees(*), workflow_type:workflow_types(*), stages:workflow_stages(*)"
    )
    .eq("id", caseId)
    .single();
  if (error) throw error;
  return data;
}

export { notifyRole, notifyUser };
