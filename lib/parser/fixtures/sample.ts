import type { ParsedStatement } from "../types";

// Three consecutive monthly statements for one SAMPLE card. Not real data.
// Payment history: month 1 paid in full on time (payment 2026-10-18, due 2026-10-21),
// month 2 paid in full but late (payment 2026-11-25, due 2026-11-21), month 3 unpaid.
// Each month: opening + sum(txns) + finance == totalDue (unit-tested).

const base = { issuer: "SAMPLE", last4: "1234", creditLimit: 250000, source: "sample" as const };

export const SAMPLE_STATEMENTS: ParsedStatement[] = [
  {
    ...base,
    statementDate: "2026-10-01", dueDate: "2026-10-21",
    opening: 18450.0, finance: 0, totalDue: 14305.16, minDue: 715,
    txns: [
      { date: "2026-09-03", description: "PAYMENT RECEIVED - THANK YOU", amount: -18450.0, kind: "payment" },
      { date: "2026-09-04", description: "SWIGGY BANGALORE IN", amount: 486.0, kind: "purchase" },
      { date: "2026-09-06", description: "AMAZON PAY INDIA PVT LTD", amount: 3499.0, kind: "purchase" },
      { date: "2026-09-07", description: "NETFLIX.COM MUMBAI", amount: 649.0, kind: "purchase" },
      { date: "2026-09-09", description: "SPOTIFY INDIA", amount: 119.0, kind: "purchase" },
      { date: "2026-09-10", description: "UBER INDIA SYSTEMS", amount: 312.4, kind: "purchase" },
      { date: "2026-09-12", description: "ZOMATO GURGAON", amount: 642.5, kind: "purchase" },
      { date: "2026-09-14", description: "HP PETROL PUMP KORAMANGALA", amount: 2500.0, kind: "purchase" },
      { date: "2026-09-17", description: "BIGBASKET BANGALORE", amount: 2860.75, kind: "purchase" },
      { date: "2026-09-19", description: "APOLLO PHARMACY", amount: 845.2, kind: "purchase" },
      { date: "2026-09-22", description: "GITHUB INC SAN FRANCISCO USD 20.00", amount: 1678.4, kind: "purchase", currency: "USD" },
      { date: "2026-09-22", description: "FOREX MARKUP FEE 3.5%", amount: 58.74, kind: "fee" },
      { date: "2026-09-22", description: "IGST 18% ON FOREX MARKUP", amount: 10.57, kind: "fee" },
      { date: "2026-09-25", description: "SWIGGY INSTAMART BANGALORE", amount: 398.0, kind: "purchase" },
      { date: "2026-09-28", description: "UBER INDIA SYSTEMS", amount: 245.6, kind: "purchase" },
    ],
    rewards: { opening: 4200, earned: 312, redeemed: 0, expired: null, closing: 4512, expiringSoon: null },
  },
  {
    ...base,
    statementDate: "2026-11-01", dueDate: "2026-11-21",
    opening: 14305.16, finance: 0, totalDue: 14264.4, minDue: 713,
    txns: [
      { date: "2026-10-03", description: "SWIGGY BANGALORE IN", amount: 512.0, kind: "purchase" },
      { date: "2026-10-05", description: "AMAZON PAY INDIA PVT LTD", amount: 1299.0, kind: "purchase" },
      { date: "2026-10-07", description: "NETFLIX.COM MUMBAI", amount: 649.0, kind: "purchase" },
      { date: "2026-10-08", description: "AMAZON PAY INDIA PVT LTD", amount: 5849.0, kind: "purchase" },
      { date: "2026-10-09", description: "SPOTIFY INDIA", amount: 119.0, kind: "purchase" },
      { date: "2026-10-11", description: "REFUND AMAZON PAY INDIA PVT LTD", amount: -1299.0, kind: "refund" },
      { date: "2026-10-12", description: "UBER INDIA SYSTEMS", amount: 289.3, kind: "purchase" },
      { date: "2026-10-14", description: "ZOMATO GURGAON", amount: 715.0, kind: "purchase" },
      { date: "2026-10-16", description: "INDIAN OIL FUEL STATION", amount: 2200.0, kind: "purchase" },
      { date: "2026-10-18", description: "PAYMENT RECEIVED - THANK YOU", amount: -14305.16, kind: "payment" },
      { date: "2026-10-20", description: "DMART AVENUE SUPERMARTS", amount: 3120.4, kind: "purchase" },
      { date: "2026-10-23", description: "NETMEDS PHARMACY", amount: 612.0, kind: "purchase" },
      { date: "2026-10-26", description: "UBER INDIA SYSTEMS", amount: 198.7, kind: "purchase" },
    ],
    rewards: { opening: 4512, earned: 298, redeemed: 2000, expired: 0, closing: 2810, expiringSoon: null },
  },
  {
    ...base,
    statementDate: "2026-12-01", dueDate: "2026-12-21",
    opening: 14264.4, finance: 412.35, totalDue: 11160.07, minDue: 558,
    txns: [
      { date: "2026-11-03", description: "SWIGGY BANGALORE IN", amount: 455.0, kind: "purchase" },
      { date: "2026-11-06", description: "AMAZON PAY INDIA PVT LTD", amount: 2149.0, kind: "purchase" },
      { date: "2026-11-07", description: "NETFLIX.COM MUMBAI", amount: 649.0, kind: "purchase" },
      { date: "2026-11-09", description: "SPOTIFY INDIA", amount: 119.0, kind: "purchase" },
      { date: "2026-11-11", description: "UBER INDIA SYSTEMS", amount: 334.1, kind: "purchase" },
      { date: "2026-11-13", description: "ZOMATO GURGAON", amount: 589.0, kind: "purchase" },
      { date: "2026-11-15", description: "BHARAT PETROLEUM FUEL", amount: 2600.0, kind: "purchase" },
      { date: "2026-11-18", description: "BIGBASKET BANGALORE", amount: 2455.6, kind: "purchase" },
      { date: "2026-11-20", description: "APOLLO PHARMACY", amount: 732.8, kind: "purchase" },
      { date: "2026-11-25", description: "PAYMENT RECEIVED - THANK YOU", amount: -14264.4, kind: "payment" },
      { date: "2026-11-26", description: "LATE PAYMENT FEE", amount: 500.0, kind: "fee" },
      { date: "2026-11-26", description: "IGST 18% ON LATE PAYMENT FEE", amount: 90.0, kind: "fee" },
      { date: "2026-12-01", description: "IGST 18% ON FINANCE CHARGES", amount: 74.22, kind: "fee" },
    ],
    rewards: {
      opening: 2810, earned: 276, redeemed: 0, expired: 150, closing: 2936,
      expiringSoon: "420 points expire on 31-01-2027",
    },
  },
];
