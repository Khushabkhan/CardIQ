const inrFmt = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** ₹1,23,456.78 (Indian digit grouping). */
export const inr = (n: number) => inrFmt.format(n);

export const pct = (n: number, digits = 1) => `${(n * 100).toFixed(digits)}%`;

/** Short axis labels in Indian units: ₹950, ₹14.2K, ₹3.4L, ₹1.2Cr. */
export function inrCompact(n: number): string {
  const a = Math.abs(n);
  const s = n < 0 ? "-" : "";
  const f = (v: number, u: string) => `${s}₹${Number(v.toFixed(1))}${u}`;
  if (a >= 1e7) return f(a / 1e7, "Cr");
  if (a >= 1e5) return f(a / 1e5, "L");
  if (a >= 1e3) return f(a / 1e3, "K");
  return `${s}₹${Math.round(a)}`;
}

const ptsFmt = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });
/** Reward points, Indian grouping: 1,23,456.5 */
export const pts = (n: number) => ptsFmt.format(n);
