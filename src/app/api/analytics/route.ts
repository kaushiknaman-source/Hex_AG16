import { requireRole, toErrorResponse } from "@/lib/auth/rbac";
import { supabaseAdmin } from "@/lib/supabase/server";

// Aggregate metrics for the Reports & Analytics page. Kept as simple grouped
// counts computed in JS (small dataset assumption for v1) rather than
// hand-written SQL aggregates, so it's easy to extend as new workflow types
// come online.
export async function GET() {
  try {
    await requireRole(["hr_operations", "admin", "hrbp"]);
    const db = supabaseAdmin();

    const [{ data: cases }, { data: letters }] = await Promise.all([
      db.from("workflow_cases").select("status, current_stage, created_at, completed_at, workflow_type:workflow_types(name)"),
      db.from("generated_letters").select("generated_at, email_status"),
    ]);

    const byStatus: Record<string, number> = {};
    const byStage: Record<string, number> = {};
    let totalTurnaroundDays = 0;
    let completedCount = 0;

    for (const c of cases ?? []) {
      byStatus[c.status] = (byStatus[c.status] ?? 0) + 1;
      byStage[c.current_stage] = (byStage[c.current_stage] ?? 0) + 1;
      if (c.status === "completed" && c.completed_at) {
        const days = (new Date(c.completed_at).getTime() - new Date(c.created_at).getTime()) / 86400000;
        totalTurnaroundDays += days;
        completedCount += 1;
      }
    }

    return Response.json({
      totalCases: cases?.length ?? 0,
      byStatus,
      byStage,
      totalLetters: letters?.length ?? 0,
      lettersSent: (letters ?? []).filter((l) => l.email_status === "sent").length,
      avgTurnaroundDays: completedCount ? Math.round((totalTurnaroundDays / completedCount) * 10) / 10 : null,
    });
  } catch (err) {
    return toErrorResponse(err);
  }
}
