/** Shown while any page in the app loads its data. */
export default function Loading() {
  return (
    <div role="status" aria-label="Loading" className="space-y-4">
      <div className="h-8 w-48 animate-pulse rounded bg-surface" />
      <div className="grid gap-3 sm:grid-cols-3">
        {[0, 1, 2].map((i) => <div key={i} className="h-24 animate-pulse rounded-xl bg-surface" />)}
      </div>
      <div className="h-64 animate-pulse rounded-xl bg-surface" />
      <span className="sr-only">Loading…</span>
    </div>
  );
}
