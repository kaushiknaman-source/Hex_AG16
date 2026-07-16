import { requireRole, toErrorResponse, ForbiddenError } from "@/lib/auth/rbac";
import { supabaseAdmin } from "@/lib/supabase/server";
import { detectMissingInformation } from "@/lib/ai/claude";

// Used by HR Operations right before Letter Generation, so a case with a
// missing rating, missing recommendation, or a stale due date gets flagged
// instead of silently producing an incomplete letter.
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const user = await requireRole(["hr_operations", "admin"]);
    const db = supabaseAdmin();

    const { data: kase } = await db.from("workflow_cases").select("*, employee:employees(*)").eq("id", id).single();
    if (!kase) throw new ForbiddenError("Case not found.");
    const { data: managerReview } = await db.from("manager_reviews").select("*").eq("workflow_case_id", id).maybeSingle();
    const { data: hrbpReview } = await db.from("hrbp_reviews").select("*").eq("workflow_case_id", id).maybeSingle();

    const snapshot = {
      case_number: kase.case_number,
      current_stage: kase.current_stage,
      due_date: kase.due_date,
      employee: { name: kase.employee?.full_name, designation: kase.employee?.designation, code: kase.employee?.employee_code },
      manager_review: managerReview,
      hrbp_review: hrbpReview,
    };

    const result = await detectMissingInformation({ caseSnapshot: snapshot, userId: user.id, caseId: id });
    return Response.json({ result });
  } catch (err) {
    return toErrorResponse(err);
  }
}
