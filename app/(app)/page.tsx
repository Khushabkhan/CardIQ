import { requireUser } from "@/lib/supabase/server";

export default async function Overview() {
  const { supabase } = await requireUser();
  const { count } = await supabase
    .from("statements")
    .select("id", { count: "exact", head: true });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Overview</h1>
      {!count ? (
        <section className="card text-center">
          <h2 className="mb-2 font-medium">No statements yet</h2>
          <p className="text-muted">
            Upload a credit card statement to see your spending, rewards and due dates.
          </p>
        </section>
      ) : (
        <p className="text-muted">{count} statement(s) saved.</p>
      )}
    </div>
  );
}
