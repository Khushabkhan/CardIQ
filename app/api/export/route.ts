import { NextResponse } from "next/server";
import { requireUser } from "@/lib/supabase/server";
import { audit } from "@/lib/audit";

const TABLES = [
  "profiles", "consents", "cards", "statements", "transactions",
  "category_overrides", "reward_entries", "owned_products", "audit_log",
] as const;

export async function GET() {
  const { supabase, user } = await requireUser();
  if (!user) return NextResponse.json({ error: "unauthorised" }, { status: 401 });

  await audit(supabase, user.id, "data.exported");
  const out: Record<string, unknown> = {
    exported_at: new Date().toISOString(),
    email: user.email,
  };
  // RLS restricts every query to the signed-in user's rows.
  for (const t of TABLES) {
    const { data, error } = await supabase.from(t).select("*");
    out[t] = error ? { error: error.message } : data;
  }
  return new NextResponse(JSON.stringify(out, null, 2), {
    headers: {
      "content-type": "application/json",
      "content-disposition": `attachment; filename="cardiq-export.json"`,
    },
  });
}
