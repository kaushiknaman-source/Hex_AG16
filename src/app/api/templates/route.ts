import { requireUser, toErrorResponse } from "@/lib/auth/rbac";
import { supabaseAdmin } from "@/lib/supabase/server";

export async function GET() {
  try {
    await requireUser();
    const db = supabaseAdmin();
    const { data, error } = await db
      .from("letter_templates")
      .select("*, workflow_type:workflow_types(code, name)")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return Response.json({ templates: data });
  } catch (err) {
    return toErrorResponse(err);
  }
}
