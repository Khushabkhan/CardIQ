import type { Recurring } from "./recurring";

/**
 * Subscriptions = recurring charges categorised "Subscriptions" (by rule, AI or the user);
 * everything else recurring (food delivery, fuel, groceries…) is a regular habit.
 */
export function splitRecurring(rows: Recurring[]) {
  return {
    subscriptions: rows.filter((r) => r.category === "Subscriptions"),
    habits: rows.filter((r) => r.category !== "Subscriptions"),
  };
}
