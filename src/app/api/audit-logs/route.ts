import { requireRole, toErrorResponse } from "@/lib/auth/rbac";
import { supabaseAdmin } from "@/lib/supabase/server";

export async function GET(req: Request) {
  try {
    await requireRole(["hr_operations", "admin"]);
    const db = supabaseAdmin();
    const url = new URL(req.url);
    const limit = Math.min(Number(url.searchParams.get("limit") ?? 50), 200);

    const { data, error } = await db
      .from("audit_logs")
      .select("*, actor:app_users(full_name, role)")
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error) throw error;
    return Response.json({ logs: data });
  } catch (err) {
    return toErrorResponse(err);
  }
}
