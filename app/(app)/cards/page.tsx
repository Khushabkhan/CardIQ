import { requireUser } from "@/lib/supabase/server";
import { loadRewardsData } from "@/lib/data/rewards";
import { CardCatalog, type CatalogGroup } from "@/components/cards/CardCatalog";
import { linkCard } from "./actions";

const ISSUERS = ["HDFC Bank", "ICICI Bank", "SBI Card", "Axis Bank"];
const DEMO = "SAMPLE";

const MESSAGES: Record<string, [string, boolean]> = {
  owned: ["Added to your cards.", false],
  removed: ["Removed from your cards.", false],
  link: ["Linked.", false],
  save: ["Could not save. Please try again.", true],
  link_err: ["Could not link that card. Please try again.", true],
};

export default async function MyCardsPage({ searchParams }: PageProps<"/cards">) {
  const { saved, error } = await searchParams;
  const { supabase } = await requireUser();
  const data = await loadRewardsData(supabase);
  if (!data) return <p role="alert" className="text-danger">Could not load your cards. Please refresh.</p>;

  const owned = data.ownedRows.map((o) => o.key);
  const ownsReal = data.ownedProducts.some((p) => p.issuer !== DEMO);
  const issuers = [...new Set(data.products.map((p) => p.issuer))]
    .filter((i) => i !== DEMO)
    .sort((a, b) => (ISSUERS.indexOf(a) + 1 || 99) - (ISSUERS.indexOf(b) + 1 || 99) || a.localeCompare(b));
  const groups: CatalogGroup[] = issuers.map((i) => ({ title: i, products: data.products.filter((p) => p.issuer === i) }));
  // Demo cards go last, and disappear once a real card is owned (except demo cards the user still holds).
  const demo = data.products.filter((p) => p.issuer === DEMO && (!ownsReal || owned.includes(p.key)));
  if (demo.length) groups.push({ title: "Demo cards", products: demo });

  const msg = MESSAGES[typeof error === "string" ? (error === "link" ? "link_err" : error) : String(saved ?? "")];
  const linkable = groups.flatMap((g) => g.products);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[28px] font-semibold tracking-tight">My cards</h1>
        <p className="mt-1 text-sm text-fg-2">Add the cards you hold. Rewards and the advisor compare your spending across them.</p>
      </div>
      {msg && <p role={msg[1] ? "alert" : "status"} className={msg[1] ? "text-danger" : "text-accent"}>{msg[0]}</p>}

      <section aria-labelledby="link-h" className="card space-y-4">
        <div>
          <h2 id="link-h" className="text-lg font-medium">Uploaded cards</h2>
          <p className="text-sm text-muted">Link each uploaded card to its product so its statements use that product&apos;s rules. Linking also adds it to your cards.</p>
        </div>
        {!data.cards.length ? <p className="text-muted">No uploaded statements yet.</p> : (
          <ul className="space-y-3">
            {data.cards.map((c) => (
              <li key={c.id}>
                <form action={linkCard} className="flex flex-wrap items-end gap-2">
                  <input type="hidden" name="cardId" value={c.id} />
                  <div className="min-w-0 flex-1 basis-full sm:basis-auto">
                    <label htmlFor={`link-${c.id}`} className="label">{c.issuer} ••{c.last4}</label>
                    <select id={`link-${c.id}`} name="productKey" defaultValue={c.product?.key ?? ""} className="input w-full">
                      <option value="">Not linked</option>
                      {groups.map((g) => (
                        <optgroup key={g.title} label={g.title}>
                          {g.products.map((p) => <option key={p.key} value={p.key}>{p.product}</option>)}
                        </optgroup>
                      ))}
                    </select>
                  </div>
                  <button className="btn-ghost">Save link</button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="cat-h" className="card space-y-4">
        <h2 id="cat-h" className="text-lg font-medium">Card catalog</h2>
        {!linkable.length ? <p className="text-muted">No cards in the catalog yet.</p> : <CardCatalog groups={groups} owned={owned} />}
      </section>
    </div>
  );
}
