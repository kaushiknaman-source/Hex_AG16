import { supabaseAdmin } from "@/lib/supabase/server";
import type { UserRole } from "@/types";

/** Notify every active user holding a given role (e.g. all HRBPs). */
export async function notifyRole(role: UserRole, message: string, link?: string) {
  const db = supabaseAdmin();
  const { data: users } = await db.from("app_users").select("id").eq("role", role).eq("is_active", true);
  if (!users?.length) return;
  await db.from("notifications").insert(
    users.map((u) => ({
      user_id: u.id,
      title: "Action required",
      message,
      type: "action_required",
      link: link ? `/confirmations/${link}` : null,
    }))
  );
}

export async function notifyUser(userId: string, title: string, message: string, link?: string) {
  await supabaseAdmin()
    .from("notifications")
    .insert({ user_id: userId, title, message, type: "info", link: link ?? null });
}
