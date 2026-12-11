const inrFmt = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** ₹1,23,456.78 (Indian digit grouping). */
export const inr = (n: number) => inrFmt.format(n);

export const pct = (n: number, digits = 1) => `${(n * 100).toFixed(digits)}%`;
