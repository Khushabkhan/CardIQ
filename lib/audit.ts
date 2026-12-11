import type { SupabaseClient } from "@supabase/supabase-js";

export async function audit(
  supabase: SupabaseClient,
  userId: string,
  action: string,
  detail?: Record<string, unknown>,
) {
  await supabase.from("audit_log").insert({ user_id: userId, action, detail: detail ?? null });
}
