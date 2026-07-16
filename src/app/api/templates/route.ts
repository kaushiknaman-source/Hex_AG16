import { requireUser, toErrorResponse } from "@/lib/auth/rbac";
import { supabaseAdmin } from "@/lib/supabase/server";

export async function GET() {
  try {
    await requireUser();
    const db = supabaseAdmin();
    const [{ data: templates, error }, { data: workflowTypes }] = await Promise.all([
      db.from("letter_templates").select("*, workflow_type:workflow_types(code, name)").order("created_at", { ascending: false }),
      db.from("workflow_types").select("code, name").order("name", { ascending: true }),
    ]);
    if (error) throw error;
    return Response.json({ templates, workflowTypes });
  } catch (err) {
    return toErrorResponse(err);
  }
}
