"use server";

import { redirect } from "next/navigation";
import { requireUser, supabaseAdmin } from "@/lib/supabase/server";

export async function signOut() {
  const { supabase } = await requireUser();
  await supabase.auth.signOut();
  redirect("/login");
}

/** Deletes the auth user; every table cascades from auth.users. */
export async function deleteAccount(form: FormData) {
  const { supabase, user } = await requireUser();
  if (!user) redirect("/login");
  if (form.get("confirm") !== "DELETE") redirect("/settings?error=confirm");
  const { error } = await supabaseAdmin().auth.admin.deleteUser(user.id);
  if (error) redirect("/settings?error=delete");
  await supabase.auth.signOut();
  redirect("/login");
}
