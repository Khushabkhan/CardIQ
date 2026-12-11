import { beforeEach, describe, expect, it, vi } from "vitest";
import { parser } from "@/lib/parser";

vi.mock("next/cache", () => ({ revalidatePath: () => {} }));

const calls: string[] = [];
vi.mock("@/lib/supabase/server", () => ({
  requireUser: async () => ({
    user: { id: "u1" },
    supabase: { from: (t: string) => { calls.push(t); throw new Error("no DB in this test"); } },
  }),
}));

const { saveStatement } = await import("./actions");
const sample = () => parser.parse(new File(["x"], "s.pdf"));

beforeEach(() => { calls.length = 0; });

describe("saveStatement guards", () => {
  it("rejects a full card number and touches no table", async () => {
    const s = { ...(await sample()), last4: "4111111111111111" };
    const res = await saveStatement(s, "", false);
    expect(res).toEqual({ ok: false, error: 'Check "last4": Last 4 digits only' });
    expect(calls).toEqual([]);
  });

  it("refuses a mismatched statement unless the user confirms", async () => {
    const s = { ...(await sample()) };
    s.totalDue += 1;
    const res = await saveStatement(s, "", false);
    expect(res).toEqual({ ok: false, error: "The totals do not match. Confirm to save anyway." });
    expect(calls).toEqual([]);
  });

  it("with confirmation, a mismatched statement proceeds to the database", async () => {
    const s = { ...(await sample()) };
    s.totalDue += 1;
    await expect(saveStatement(s, "", true)).rejects.toThrow("no DB");
    expect(calls).toEqual(["cards"]);
  });
});
