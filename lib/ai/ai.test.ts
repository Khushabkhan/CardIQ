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
