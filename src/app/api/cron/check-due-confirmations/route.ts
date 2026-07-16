import { supabaseAdmin } from "@/lib/supabase/server";
import { createCase } from "@/lib/workflow-engine/engine";

// Configure in vercel.json as a scheduled function, e.g. daily at 06:00 IST.
// Protected by CRON_SECRET so it can't be triggered by the public internet.
export async function GET(req: Request) {
  const auth = req.headers.get("authorization");
  if (auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = supabaseAdmin();
  const thirtyDaysFromNow = new Date();
  thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);

  // Employees due for confirmation within 30 days, still on probation, with no open case yet.
  const { data: dueEmployees, error } = await db
    .from("employees")
    .select("id, confirmation_due_date, employment_status")
    .lte("confirmation_due_date", thirtyDaysFromNow.toISOString().slice(0, 10))
    .eq("employment_status", "probation");

  if (error) return Response.json({ error: error.message }, { status: 500 });

  let created = 0;
  for (const emp of dueEmployees ?? []) {
    const { data: existingCase } = await db
      .from("workflow_cases")
      .select("id")
      .eq("employee_id", emp.id)
      .in("status", ["draft", "in_progress"])
      .maybeSingle();
    if (existingCase) continue;

    // System-initiated cases are attributed to a service account row (seed one
    // `app_users` record with role='hr_operations' and use its id here).
    const systemUserId = process.env.SYSTEM_HR_OPERATIONS_USER_ID;
    if (!systemUserId) continue;

    await createCase({
      workflowTypeCode: "confirmation",
      employeeId: emp.id,
      initiatedBy: systemUserId,
      dueDate: emp.confirmation_due_date,
      priority: "high",
    });
    created += 1;
  }

  return Response.json({ checked: dueEmployees?.length ?? 0, casesCreated: created });
}
