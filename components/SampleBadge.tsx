/** Shown wherever on-screen data comes from a sample (mock) statement. */
export function SampleBadge({ show = true }: { show?: boolean }) {
  if (!show) return null;
  return (
    <span
      className="inline-flex items-center rounded-full border border-amber-400/50 bg-amber-400/10 px-2.5 py-0.5 text-xs font-medium text-amber-300"
      title="This data comes from a built-in sample statement, not your real statement."
    >
      Sample statement
    </span>
  );
}
