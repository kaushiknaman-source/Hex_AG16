import { requireUser, toErrorResponse, ForbiddenError } from "@/lib/auth/rbac";
import { getCaseWithDetails } from "@/lib/workflow-engine/engine";
import { supabaseAdmin } from "@/lib/supabase/server";

async function assertCanView(caseId: string, user: { id: string; role: string }) {
  if (user.role === "hr_operations" || user.role === "admin") return;
  const db = supabaseAdmin();
  const { data: kase } = await db.from("workflow_cases").select("employee_id").eq("id", caseId).single();
  if (!kase) throw new ForbiddenError("Case not found or not accessible.");
  const { data: emp } = await db.from("employees").select("reporting_manager_id, hrbp_id").eq("id", kase.employee_id).single();
  const allowed = emp && (emp.reporting_manager_id === user.id || emp.hrbp_id === user.id);
  if (!allowed) throw new ForbiddenError("You do not have access to this case.");
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const user = await requireUser();
    await assertCanView(id, user);
    const kase = await getCaseWithDetails(id);
    const db = supabaseAdmin();
    const [{ data: managerReview }, { data: hrbpReview }, { data: letters }] = await Promise.all([
      db.from("manager_reviews").select("*").eq("workflow_case_id", id).maybeSingle(),
      db.from("hrbp_reviews").select("*").eq("workflow_case_id", id).maybeSingle(),
      db.from("generated_letters").select("*").eq("workflow_case_id", id).order("generated_at", { ascending: false }),
    ]);
    return Response.json({ case: kase, managerReview, hrbpReview, letters });
  } catch (err) {
    return toErrorResponse(err);
  }
}
