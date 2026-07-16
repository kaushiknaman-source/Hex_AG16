import { z } from "zod";
import { requireRole, requireUser, toErrorResponse, ForbiddenError } from "@/lib/auth/rbac";
import { supabaseAdmin } from "@/lib/supabase/server";
import { createCase } from "@/lib/workflow-engine/engine";
import { isPhase2Type } from "@/lib/workflow-engine/phase2-config";

const createCaseSchema = z.object({
  employeeId: z.string().uuid(),
  dueDate: z.string().optional(),
  priority: z.enum(["low", "medium", "high"]).optional(),
});

export async function POST(req: Request, { params }: { params: Promise<{ type: string }> }) {
  try {
    const { type } = await params;
    if (!isPhase2Type(type)) throw new ForbiddenError(`Unknown or unsupported workflow type: ${type}`);

    const user = await requireRole(["hr_operations", "admin"]);
    const body = createCaseSchema.parse(await req.json());

    const kase = await createCase({
      workflowTypeCode: type,
      employeeId: body.employeeId,
      initiatedBy: user.id,
      dueDate: body.dueDate,
      priority: body.priority,
    });

    return Response.json({ case: kase }, { status: 201 });
  } catch (err) {
    return toErrorResponse(err);
  }
}

export async function GET(req: Request, { params }: { params: Promise<{ type: string }> }) {
  try {
    const { type } = await params;
    if (!isPhase2Type(type)) throw new ForbiddenError(`Unknown or unsupported workflow type: ${type}`);

    const user = await requireUser();
    const db = supabaseAdmin();
    const url = new URL(req.url);
    const statusFilter = url.searchParams.get("status");

    let query = db
      .from("workflow_cases")
      .select("*, employee:employees(*), workflow_type:workflow_types!inner(code)")
      .eq("workflow_type.code", type)
      .order("created_at", { ascending: false });

    if (statusFilter) query = query.eq("status", statusFilter);

    if (user.role === "reporting_manager") {
      const { data: myEmployees } = await db.from("employees").select("id").eq("reporting_manager_id", user.id);
      const ids = (myEmployees ?? []).map((e) => e.id);
      query = query.in("employee_id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]);
    } else if (user.role === "hrbp") {
      const { data: myEmployees } = await db.from("employees").select("id").eq("hrbp_id", user.id);
      const ids = (myEmployees ?? []).map((e) => e.id);
      query = query.in("employee_id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]);
    }

    const { data, error } = await query;
    if (error) throw error;

    return Response.json({ cases: data });
  } catch (err) {
    return toErrorResponse(err);
  }
}
