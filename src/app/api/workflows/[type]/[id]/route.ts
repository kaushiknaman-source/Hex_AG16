import { requireUser, toErrorResponse, ForbiddenError } from "@/lib/auth/rbac";
import { getCaseWithDetails } from "@/lib/workflow-engine/engine";
import { supabaseAdmin } from "@/lib/supabase/server";
import { isPhase2Type } from "@/lib/workflow-engine/phase2-config";

async function assertCanView(caseId: string, user: { id: string; role: string }) {
  if (user.role === "hr_operations" || user.role === "admin") return;
  const db = supabaseAdmin();
  const { data: kase } = await db.from("workflow_cases").select("employee_id").eq("id", caseId).single();
  if (!kase) throw new ForbiddenError("Case not found or not accessible.");
  const { data: emp } = await db.from("employees").select("reporting_manager_id, hrbp_id").eq("id", kase.employee_id).single();
  const allowed = emp && (emp.reporting_manager_id === user.id || emp.hrbp_id === user.id);
  if (!allowed) throw new ForbiddenError("You do not have access to this case.");
}

export async function GET(_req: Request, { params }: { params: Promise<{ type: string; id: string }> }) {
  try {
    const { type, id } = await params;
    if (!isPhase2Type(type)) throw new ForbiddenError(`Unknown or unsupported workflow type: ${type}`);

    const user = await requireUser();
    await assertCanView(id, user);
    const kase = await getCaseWithDetails(id);
    const db = supabaseAdmin();
    const { data: letters } = await db.from("generated_letters").select("*").eq("workflow_case_id", id).order("generated_at", { ascending: false });
    return Response.json({ case: kase, letters });
  } catch (err) {
    return toErrorResponse(err);
  }
}
