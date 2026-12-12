"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import { audit } from "@/lib/audit";
import type { Assumptions } from "@/lib/data/rewards";

const KEY = /^(card:[0-9a-f-]{36}|[^|]{1,80}\|[^|]{1,80})$/;

/** Saves (or clears, when empty) the user's point value for a product or an unlinked card. */
export async function savePointValue(form: FormData) {
  const { supabase, user } = await requireUser();
  if (!user) redirect("/login");
  const key = String(form.get("key") ?? "");
  const raw = String(form.get("value") ?? "").trim();
  const value = raw === "" ? null : Number(raw);
  if (!KEY.test(key) || (value != null && !(Number.isFinite(value) && value > 0 && value <= 100))) {
    redirect("/rewards?error=pv");
  }

  const { data, error } = await supabase.from("profiles").select("assumptions").eq("id", user.id).single();
  if (error) redirect("/rewards?error=save");
  const a = (data.assumptions ?? {}) as Assumptions;
  const pointValues = { ...(a.pointValues ?? {}) };
  if (value == null) delete pointValues[key];
  else pointValues[key] = value;

  const { error: e } = await supabase.from("profiles").update({ assumptions: { ...a, pointValues } }).eq("id", user.id);
  if (e) redirect("/rewards?error=save");
  await audit(supabase, user.id, "assumptions.point_value", { key, value });
  revalidatePath("/rewards");
  redirect("/rewards?saved=pv#point-values");
}
