import { interpretPurchase } from "./purchase";
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { redact } from "./redact";
import { callJson, extractJson } from "./json";
import { categoriseMerchants } from "./categorise";
import { TtlCache } from "./cache";
import type { Category } from "@/lib/engine/categories";

describe("redact", () => {
  it.each([
    ["CARD 4111 1111 1111 1111 PAID", "CARD [CARD] PAID"],
    ["XXXX XXXX XXXX 1234", "[CARD]"],
    ["Card ending ****1234", "Card ending [CARD]"],
    ["Call +91 98450 12345 now", "Call [PHONE] now"],
    ["mobile 9845012345", "mobile [PHONE]"],
    ["mail rahul.s@gmail.com", "mail [EMAIL]"],
    ["UPI/RAHUL SHARMA/rahul@okaxis", "UPI/[NAME]/[UPI-ID]"],
    ["MR RAHUL SHARMA", "[NAME]"],
    ["12 5th Cross Indiranagar Road, Bengaluru 560038", "[ADDRESS], Bengaluru [PIN]"],
  ])("%s", (input, out) => expect(redact(input)).toBe(out));

  it("leaves ordinary merchant names alone", () => {
    for (const m of ["AMAZON PAY", "SWIGGY", "GITHUB", "HP PETROL PUMP KORAMANGALA"]) {
      expect(redact(m)).toBe(m);
    }
  });
});

describe("callJson", () => {
  const schema = z.object({ a: z.number() });
  const req = { system: "s", user: "u", maxTokens: 10 };

  it("extracts JSON from fenced replies", () => {
    expect(extractJson('```json\n{"a":1}\n```')).toEqual({ a: 1 });
  });

  it("retries once on invalid output, then succeeds", async () => {
    const call = vi.fn().mockResolvedValueOnce("not json").mockResolvedValueOnce('{"a":2}');
    await expect(callJson(call, req, schema)).resolves.toEqual({ a: 2 });
    expect(call).toHaveBeenCalledTimes(2);
  });

  it("gives up after the attempts and on schema mismatch", async () => {
    const call = vi.fn().mockResolvedValue('{"a":"x"}');
    await expect(callJson(call, req, schema)).rejects.toThrow();
    expect(call).toHaveBeenCalledTimes(2);
  });

  it("times out", async () => {
    const call = () => new Promise<string>(() => {});
    await expect(callJson(call, req, schema, { deadlineMs: 20 })).rejects.toThrow("timed out");
  });
});

describe("categoriseMerchants", () => {
  const reply = (results: { i: number; category: string }[]) => JSON.stringify({ results });

  it("batches all merchants into ONE call, maps by index, caches results", async () => {
    const cache = new TtlCache<Category>();
    const call = vi.fn().mockResolvedValue(reply([
      { i: 0, category: "Shopping" }, { i: 1, category: "Bills & Utilities" },
    ]));
    const r = await categoriseMerchants(["AMAZON PAY", "GITHUB", "AMAZON PAY"], { call, cache });
    expect(call).toHaveBeenCalledTimes(1);
    expect(call.mock.calls[0][0].user).toBe("Merchants:\n0. AMAZON PAY\n1. GITHUB");
    expect(Object.fromEntries(r.categories)).toEqual({ "AMAZON PAY": "Shopping", GITHUB: "Bills & Utilities" });

    const again = await categoriseMerchants(["GITHUB"], { call, cache });
    expect(again).toMatchObject({ status: "ok", calledModel: false });
    expect(call).toHaveBeenCalledTimes(1);
  });

  it("unknown category from the model becomes Other", async () => {
    const call = vi.fn().mockResolvedValue(reply([{ i: 0, category: "Crypto" }]));
    const r = await categoriseMerchants(["X"], { call, cache: new TtlCache() });
    expect(r.categories.get("X")).toBe("Other");
  });

  it("no key → unavailable, no throw", async () => {
    const r = await categoriseMerchants(["X"], { call: null, cache: new TtlCache() });
    expect(r).toMatchObject({ status: "unavailable", calledModel: false });
    expect(r.categories.size).toBe(0);
  });

  it("model error → error status, no throw", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const call = vi.fn().mockRejectedValue(new Error("403"));
    const r = await categoriseMerchants(["X"], { call, cache: new TtlCache() });
    expect(r.status).toBe("error");
    expect(r.categories.size).toBe(0);
  });

  it("redacts before sending", async () => {
    const call = vi.fn().mockResolvedValue(reply([]));
    await categoriseMerchants(["UPI/RAHUL SHARMA/rahul@okaxis"], { call, cache: new TtlCache() });
    expect(call.mock.calls[0][0].user).toBe("Merchants:\n0. UPI/[NAME]/[UPI-ID]");
  });
});

describe("writeNarrative", async () => {
  const { writeNarrative } = await import("./narrative");
  const facts = { month: "November 2026", spend: "₹10,083.50", topCategory: "Shopping" };
  const tpl = "In {month} you spent {spend}. Your largest category was {topCategory}.";

  it("no AI → template filled from facts", async () => {
    expect(await writeNarrative(tpl, facts, { call: null })).toEqual({
      text: "In November 2026 you spent ₹10,083.50. Your largest category was Shopping.", aiWorded: false,
    });
  });

  it("safe rewording is used, figures still inserted by template", async () => {
    const call = vi.fn().mockResolvedValue('{"text":"{month}: total spend {spend}, mostly {topCategory}."}');
    expect(await writeNarrative(tpl, facts, { call })).toEqual({
      text: "November 2026: total spend ₹10,083.50, mostly Shopping.", aiWorded: true,
    });
  });

  it("rewording that invents a figure is rejected", async () => {
    const call = vi.fn().mockResolvedValue('{"text":"You spent {spend}, about 10% more than usual."}');
    const r = await writeNarrative(tpl + " ", facts, { call }); // different template → no cache hit
    expect(r.aiWorded).toBe(false);
    expect(r.text).toContain("₹10,083.50");
  });
});

describe("writeNarrative keeps every figure", async () => {
  const { writeNarrative } = await import("./narrative");
  it("rewording that drops a placeholder is rejected", async () => {
    const facts = { month: "Nov", spend: "₹1.00", change: "down 5.0%" };
    const call = vi.fn().mockResolvedValue('{"text":"In {month} you spent {spend}. There was a change."}');
    const r = await writeNarrative("In {month} you spent {spend}, {change}.", facts, { call });
    expect(r).toEqual({ text: "In Nov you spent ₹1.00, down 5.0%.", aiWorded: false });
  });
});

describe("interpretPurchase", () => {
  it("validates the model reply and redacts input", async () => {
    let sent = "";
    const call = async (r: { user: string }) => {
      sent = r.user;
      return '{"amount":80000,"category":"Shopping","merchant":"Amazon","international":false}';
    };
    const r = await interpretPurchase("₹80,000 laptop on Amazon, card 4111 1111 1111 1111", { call });
    expect(r).toEqual({ status: "ok", value: { amount: 80000, category: "Shopping", merchant: "Amazon", international: false } });
    expect(sent).not.toMatch(/4111/);
  });
  it("falls back to a manual guess when AI is unavailable or invalid", async () => {
    expect(await interpretPurchase("Rs 2,500 shoes", { call: null }))
      .toEqual({ status: "unavailable", value: { amount: 2500, category: "Other", merchant: "", international: false } });
    const bad = await interpretPurchase("Rs 3,000 dinner", { call: async () => '{"amount":"lots"}' });
    expect(bad.status).toBe("error");
    expect(bad.value.amount).toBe(3000);
  });
});
