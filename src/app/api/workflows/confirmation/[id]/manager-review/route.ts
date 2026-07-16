import { z } from "zod";
import { requireRole, toErrorResponse, ForbiddenError } from "@/lib/auth/rbac";
import { supabaseAdmin } from "@/lib/supabase/server";
import { advanceStage } from "@/lib/workflow-engine/engine";
import { summarizeManagerFeedback } from "@/lib/ai/claude";

const schema = z.object({
  recommendation: z.enum(["confirm", "extend_probation"]),
  performanceRating: z.number().int().min(1).max(5),
  strengths: z.string().optional(),
  areasOfImprovement: z.string().optional(),
  extensionReason: z.string().optional(),
  extensionMonths: z.number().int().min(1).max(12).optional(),
  rawNotes: z.string().min(1, "Please add review notes before submitting."),
  useAiSummary: z.boolean().optional(),
});

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const user = await requireRole(["reporting_manager", "admin"]);
    const body = schema.parse(await req.json());
    const db = supabaseAdmin();

    const { data: kase } = await db.from("workflow_cases").select("*, employee:employees(*)").eq("id", id).single();
    if (!kase) throw new ForbiddenError("Case not found.");
    if (user.role !== "admin" && kase.employee.reporting_manager_id !== user.id) {
      throw new ForbiddenError("You are not the reporting manager for this employee.");
    }
    if (kase.current_stage !== "manager_review") {
      throw new ForbiddenError(`This case is not currently awaiting manager review (stage: ${kase.current_stage}).`);
    }

    let aiSummary: string | null = null;
    if (body.useAiSummary) {
      aiSummary = await summarizeManagerFeedback({
        rawNotes: body.rawNotes,
        employeeName: kase.employee.full_name,
        designation: kase.employee.designation,
        userId: user.id,
        caseId: id,
      });
    }

    const { error: reviewErr } = await db.from("manager_reviews").insert({
      workflow_case_id: id,
      reviewer_id: user.id,
      recommendation: body.recommendation,
      performance_rating: body.performanceRating,
      strengths: body.strengths ?? null,
      areas_of_improvement: body.areasOfImprovement ?? null,
      extension_reason: body.extensionReason ?? null,
      extension_months: body.extensionMonths ?? null,
      ai_generated_summary: aiSummary,
      raw_notes: body.rawNotes,
    });
    if (reviewErr) throw reviewErr;

    const updated = await advanceStage({
      caseId: id,
      actorId: user.id,
      comments: `Recommendation: ${body.recommendation}`,
      aiSummary: aiSummary ?? undefined,
    });

    return Response.json({ case: updated, aiSummary });
  } catch (err) {
    return toErrorResponse(err);
  }
}
