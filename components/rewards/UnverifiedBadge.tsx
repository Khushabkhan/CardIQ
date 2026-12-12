/** Shown wherever a figure depends on card_rules rows that have not been verified against a source. */
export function UnverifiedBadge({ show = true }: { show?: boolean }) {
  if (!show) return null;
  return (
    <span
      className="pill pill-orange"
      title="These reward rules have no verified date or are marked 'to be verified'. Figures based on them are placeholders."
    >
      Unverified rules
    </span>
  );
}
