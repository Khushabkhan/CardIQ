import { z } from "zod";
import type { ParsedStatement } from "./types";

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD");
const money = z.number().finite();

export const txnSchema = z.object({
  date,
  description: z.string().trim().min(1).max(200),
  amount: money,
  kind: z.enum(["purchase", "refund", "payment", "fee", "interest"]),
  currency: z.string().regex(/^[A-Z]{3}$/).optional(),
});

/** Validates a statement (parsed or user-edited) before it is saved. */
export const statementSchema = z.object({
  issuer: z.string().trim().min(1).max(60),
  last4: z.string().regex(/^\d{4}$/, "Last 4 digits only"),
  statementDate: date,
  dueDate: date,
  totalDue: money,
  minDue: money,
  creditLimit: money.positive().nullable(),
  opening: money,
  finance: money,
  txns: z.array(txnSchema).max(2000),
  rewards: z.object({
    opening: money, earned: money, redeemed: money,
    expired: money.nullable(), closing: money,
    expiringSoon: z.string().max(200).nullable(),
  }),
  source: z.enum(["sample", "parsed"]),
}) satisfies z.ZodType<ParsedStatement>;
