import { z } from "zod";
import { requireUser, toErrorResponse, ForbiddenError } from "@/lib/auth/rbac";
import { supabaseAdmin } from "@/lib/supabase/server";
import { advanceStage } from "@/lib/workflow-engine/engine";
import { isPhase2Type, type Phase2Type } from "@/lib/workflow-engine/phase2-config";
import type { UserRole } from "@/types";

// One schema per (workflow type, stage) combination. This is the only place
// that needs to change to add a new Phase 2 field — no new tables, no new
// route files.
const schemas: Record<string, z.ZodTypeAny> = {
  "promotion:manager_review": z.object({
    newDesignation: z.string().min(1),
    newGrade: z.string().optional(),
    effectiveDate: z.string(),
    notes: z.string().optional(),
  }),
  "promotion:hrbp_review": z.object({
    decision: z.enum(["approve", "reject"]),
    comments: z.string().optional(),
  }),
  "salary_review:manager_review": z.object({
    newSalaryAmount: z.string().min(1),
    currency: z.string().default("INR"),
    effectiveDate: z.string(),
    notes: z.string().optional(),
  }),
  "salary_review:hrbp_review": z.object({
    decision: z.enum(["approve", "reject"]),
    comments: z.string().optional(),
  }),
  "transfer:hrbp_review": z.object({
    newDepartment: z.string().min(1),
    newLocation: z.string().optional(),
    effectiveDate: z.string(),
    decision: z.enum(["approve", "reject"]),
    comments: z.string().optional(),
  }),
  "exit:hrbp_review": z.object({
    lastWorkingDay: z.string(),
    exitType: z.string().min(1),
    reason: z.string().optional(),
    decision: z.enum(["approve", "reject"]),
    comments: z.string().optional(),
  }),
};

export async function POST(req: Request, { params }: { params: Promise<{ type: string; id: string }> }) {
  try {
    const { type, id } = await params;
    if (!isPhase2Type(type)) throw new ForbiddenError(`Unknown or unsupported workflow type: ${type}`);
    const workflowType = type as Phase2Type;

    const user = await requireUser();
    const db = supabaseAdmin();

    const { data: kase } = await db
      .from("workflow_cases")
      .select("*, employee:employees(*), workflow_type:workflow_types(*)")
      .eq("id", id)
      .single();
    if (!kase) throw new ForbiddenError("Case not found.");

    const stageDef = (kase.workflow_type.stage_definition as { key: string; role: UserRole }[]).find(
      (s) => s.key === kase.current_stage
    );
    if (!stageDef) throw new Error(`Case is at an unrecognized stage: ${kase.current_stage}`);

    // Only the role assigned to this stage (or admin) can act on it, and only
    // if it's actually their employee (mirrors the manager/HRBP checks used
    // for Confirmation).
    if (user.role !== "admin" && user.role !== stageDef.role) {
      throw new ForbiddenError(`This stage requires a ${stageDef.role.replace("_", " ")}, not your role.`);
    }
    if (user.role === "reporting_manager" && kase.employee.reporting_manager_id !== user.id) {
      throw new ForbiddenError("You are not the reporting manager for this employee.");
    }
    if (user.role === "hrbp" && kase.employee.hrbp_id !== user.id) {
      throw new ForbiddenError("You are not the HRBP assigned to this employee.");
    }

    const schemaKey = `${workflowType}:${kase.current_stage}`;
    const schema = schemas[schemaKey];
    if (!schema) throw new Error(`No action is expected at this stage (${kase.current_stage}) for ${workflowType}.`);

    const body = schema.parse(await req.json());

    const metadataKey = `${kase.current_stage}_action`;
    const updatedMetadata = { ...(kase.metadata ?? {}), [metadataKey]: body };
    const { error: metaErr } = await db.from("workflow_cases").update({ metadata: updatedMetadata }).eq("id", id);
    if (metaErr) throw metaErr;

    const isRejection = "decision" in body && body.decision === "reject";
    const comments =
      "decision" in body
        ? `Decision: ${body.decision}${(body as any).comments ? ` — ${(body as any).comments}` : ""}`
        : `${kase.current_stage.replace(/_/g, " ")} submitted.`;

    const updated = await advanceStage({ caseId: id, actorId: user.id, comments, markRejected: isRejection });

    return Response.json({ case: updated });
  } catch (err) {
    return toErrorResponse(err);
  }
}
