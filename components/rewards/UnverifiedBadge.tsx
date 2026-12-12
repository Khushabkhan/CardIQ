/** Shown wherever a figure depends on card_rules rows that have not been verified against a source. */
export function UnverifiedBadge({ show = true }: { show?: boolean }) {
  if (!show) return null;
  return (
    <span
      className="inline-flex items-center rounded-full border border-orange-400/50 bg-orange-400/10 px-2.5 py-0.5 text-xs font-medium text-orange-300"
      title="These reward rules have no verified date or are marked 'to be verified'. Figures based on them are placeholders."
    >
      Unverified rules
    </span>
  );
}
