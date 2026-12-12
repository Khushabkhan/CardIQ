/** Shown wherever on-screen data comes from a sample (mock) statement. */
export function SampleBadge({ show = true }: { show?: boolean }) {
  if (!show) return null;
  return (
    <span
      className="pill pill-amber"
      title="This data comes from a built-in sample statement, not your real statement."
    >
      Sample statement
    </span>
  );
}
