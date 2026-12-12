"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { SupabaseClient } from "@supabase/supabase-js";
import { requireUser } from "@/lib/supabase/server";
import { audit } from "@/lib/audit";
import { loadRules } from "@/lib/data/rewards";
import { productKey } from "@/lib/engine/rewards";

/** Finds a catalog product by key; only products that exist in card_rules can be owned or linked. */
async function catalogProduct(supabase: SupabaseClient, key: string) {
  const rules = await loadRules(supabase);
  const r = rules?.find((x) => productKey(x.issuer, x.product) === key);
  return r ? { issuer: r.issuer, product: r.product } : null;
}

/** Adds a product to the user's cards (no-op if already owned). Returns the owned row id. */
async function own(supabase: SupabaseClient, userId: string, p: { issuer: string; product: string }) {
  const { data, error } = await supabase.from("owned_products")
    .upsert({ user_id: userId, ...p }, { onConflict: "user_id,issuer,product" })
    .select("id").single();
  return error ? null : (data.id as string);
}

export async function addProduct(form: FormData) {
  const { supabase, user } = await requireUser();
  if (!user) redirect("/login");
  const p = await catalogProduct(supabase, String(form.get("key") ?? ""));
  if (!p || !(await own(supabase, user.id, p))) redirect("/cards?error=save");
  await audit(supabase, user.id, "cards.owned_added", p);
  revalidatePath("/", "layout");
  redirect("/cards?saved=owned");
}

export async function removeProduct(form: FormData) {
  const { supabase, user } = await requireUser();
  if (!user) redirect("/login");
  const p = await catalogProduct(supabase, String(form.get("key") ?? ""));
  if (!p) redirect("/cards?error=save");
  // Linked cards become unlinked (owned_product_id is set null by the foreign key).
  const { error } = await supabase.from("owned_products").delete().match({ issuer: p.issuer, product: p.product });
  if (error) redirect("/cards?error=save");
  await audit(supabase, user.id, "cards.owned_removed", p);
  revalidatePath("/", "layout");
  redirect("/cards?saved=removed");
}

/** Links an uploaded card (and its statements) to a catalog product, adding it to the user's cards. "" unlinks. */
export async function linkCard(form: FormData) {
  const { supabase, user } = await requireUser();
  if (!user) redirect("/login");
  const cardId = String(form.get("cardId") ?? "");
  const key = String(form.get("productKey") ?? "");

  let ownedId: string | null = null;
  let product: string | undefined;
  if (key) {
    const p = await catalogProduct(supabase, key);
    ownedId = p ? await own(supabase, user.id, p) : null;
    if (!p || !ownedId) redirect("/cards?error=link");
    product = p.product;
  }
  const { data, error } = await supabase.from("cards")
    .update({ owned_product_id: ownedId, ...(product ? { product } : {}) }).eq("id", cardId).select("id");
  if (error || !data?.length) redirect("/cards?error=link");
  await audit(supabase, user.id, "cards.linked", { cardId, product: key || null });
  revalidatePath("/", "layout");
  redirect("/cards?saved=link");
}
