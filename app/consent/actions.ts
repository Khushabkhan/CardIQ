"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import { audit } from "@/lib/audit";

const CONSENT_VERSION = "v1";

export async function acceptConsent(form: FormData) {
  const { supabase, user } = await requireUser();
  if (!user) redirect("/login");
  if (form.get("agree") !== "on") redirect("/consent?error=1");
  const { error } = await supabase.from("consents").insert({
    user_id: user.id,
    version: CONSENT_VERSION,
    ai_processing: true,
  });
  if (error) redirect("/consent?error=2");
  await audit(supabase, user.id, "consent.accepted", { version: CONSENT_VERSION });
  redirect("/");
}
