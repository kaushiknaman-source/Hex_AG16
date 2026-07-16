import { z } from "zod";
import { requireRole, toErrorResponse, ForbiddenError } from "@/lib/auth/rbac";
import { supabaseAdmin } from "@/lib/supabase/server";
import { advanceStage } from "@/lib/workflow-engine/engine";

const schema = z.object({
  decision: z.enum(["approve", "reject", "modify"]),
  comments: z.string().optional(),
  modifiedRecommendation: z.enum(["confirm", "extend_probation"]).optional(),
});

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const user = await requireRole(["hrbp", "admin"]);
    const body = schema.parse(await req.json());
    const db = supabaseAdmin();

    const { data: kase } = await db.from("workflow_cases").select("*, employee:employees(*)").eq("id", id).single();
    if (!kase) throw new ForbiddenError("Case not found.");
    if (user.role !== "admin" && kase.employee.hrbp_id !== user.id) {
      throw new ForbiddenError("You are not the HRBP assigned to this employee.");
    }
    if (kase.current_stage !== "hrbp_review") {
      throw new ForbiddenError(`This case is not currently awaiting HRBP review (stage: ${kase.current_stage}).`);
    }
    if (body.decision === "modify" && !body.modifiedRecommendation) {
      throw new ForbiddenError("A modified recommendation is required when decision is 'modify'.");
    }

    const { error: reviewErr } = await db.from("hrbp_reviews").insert({
      workflow_case_id: id,
      reviewer_id: user.id,
      decision: body.decision,
      comments: body.comments ?? null,
      modified_recommendation: body.modifiedRecommendation ?? null,
    });
    if (reviewErr) throw reviewErr;

    // If HRBP modifies the recommendation, patch it onto the original manager review
    // so downstream letter generation always reads a single source of truth.
    if (body.decision === "modify" && body.modifiedRecommendation) {
      await db
        .from("manager_reviews")
        .update({ recommendation: body.modifiedRecommendation })
        .eq("workflow_case_id", id);
    }

    const updated = await advanceStage({
      caseId: id,
      actorId: user.id,
      comments: `HRBP decision: ${body.decision}${body.comments ? ` — ${body.comments}` : ""}`,
      markRejected: body.decision === "reject",
    });

    return Response.json({ case: updated });
  } catch (err) {
    return toErrorResponse(err);
  }
}
