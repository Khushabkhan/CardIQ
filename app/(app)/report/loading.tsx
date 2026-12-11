export default function Loading() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading report">
      <div className="h-8 w-56 animate-pulse rounded bg-white/10" />
      <div className="card h-24 animate-pulse" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[0, 1, 2, 3].map((i) => <div key={i} className="card h-20 animate-pulse" />)}
      </div>
      <div className="card h-72 animate-pulse" />
    </div>
  );
}
