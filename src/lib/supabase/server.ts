import { createClient, SupabaseClient } from "@supabase/supabase-js";

// Server-side client using the service role key. Never import this from a
// client component — it bypasses Row Level Security by design, so every
// route handler that uses it MUST perform its own RBAC check via
// `lib/auth/rbac.ts` before reading or writing data.
let cached: SupabaseClient | null = null;

export function supabaseAdmin(): SupabaseClient {
  if (cached) return cached;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY. Set them in .env.local (see .env.example)."
    );
  }

  cached = createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  return cached;
}
