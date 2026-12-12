"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import { audit } from "@/lib/audit";
import { loadRules } from "@/lib/data/rewards";
import { productKey } from "@/lib/engine/rewards";

/** Replaces the user's owned products with the ticked ones (only products that exist in card_rules). */
export async function setOwnedProducts(form: FormData) {
  const { supabase, user } = await requireUser();
  if (!user) redirect("/login");
  const rules = await loadRules(supabase);
  if (!rules) redirect("/cards?error=save");
  const known = new Map(rules.map((r) => [productKey(r.issuer, r.product), r]));
  const wanted = new Set(form.getAll("product").map(String).filter((k) => known.has(k)));

  const { data: current, error } = await supabase.from("owned_products").select("id, issuer, product");
  if (error) redirect("/cards?error=save");
  const remove = (current ?? []).filter((o) => !wanted.has(productKey(o.issuer, o.product))).map((o) => o.id);
  const have = new Set((current ?? []).map((o) => productKey(o.issuer, o.product)));
  const add = [...wanted].filter((k) => !have.has(k)).map((k) => {
    const r = known.get(k)!;
    return { user_id: user.id, issuer: r.issuer, product: r.product };
  });

  if (remove.length) {
    const { error: e } = await supabase.from("owned_products").delete().in("id", remove);
    if (e) redirect("/cards?error=save");
  }
  if (add.length) {
    const { error: e } = await supabase.from("owned_products").insert(add);
    if (e) redirect("/cards?error=save");
  }
  await audit(supabase, user.id, "cards.owned_updated", { owned: [...wanted] });
  revalidatePath("/", "layout");
  redirect("/cards?saved=owned");
}

/** Links an uploaded card (and so its statements) to one of the user's owned products, or unlinks it. */
export async function linkCard(form: FormData) {
  const { supabase, user } = await requireUser();
  if (!user) redirect("/login");
  const cardId = String(form.get("cardId") ?? "");
  const ownedId = String(form.get("ownedProductId") ?? "");

  let product: string | null = null;
  if (ownedId) {
    // RLS: only finds the user's own product, so another user's id cannot be linked.
    const { data } = await supabase.from("owned_products").select("product").eq("id", ownedId).maybeSingle();
    if (!data) redirect("/cards?error=link");
    product = data.product;
  }
  const { data: updated, error } = await supabase.from("cards")
    .update({ owned_product_id: ownedId || null, ...(product ? { product } : {}) })
    .eq("id", cardId).select("id");
  if (error || !updated?.length) redirect("/cards?error=link");
  await audit(supabase, user.id, "cards.linked", { cardId, ownedProductId: ownedId || null });
  revalidatePath("/", "layout");
  redirect("/cards?saved=link");
}
