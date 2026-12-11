"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import { audit } from "@/lib/audit";
import { CONSENT_VERSION } from "@/lib/consent";

export async function acceptConsent(form: FormData) {
  const { supabase, user } = await requireUser();
  if (!user) redirect("/login");
  // An unticked checkbox is absent from FormData; a ticked one submits "on".
  if (form.get("agree") !== "on") redirect("/consent?error=unticked");
  const { error } = await supabase.from("consents").insert({
    user_id: user.id,
    version: CONSENT_VERSION,
    ai_processing: true,
  });
  if (error) {
    console.error("consent insert failed:", error.code, error.message);
    redirect("/consent?error=save");
  }
  await audit(supabase, user.id, "consent.accepted", { version: CONSENT_VERSION });
  redirect("/");
}
