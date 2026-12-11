import { beforeEach, describe, expect, it, vi } from "vitest";

// redirect() throws in Next.js; mimic that so control flow stops.
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT:${url}`);
  },
}));

const inserts: { table: string; row: unknown }[] = [];
let insertError: { code: string; message: string } | null = null;
let user: { id: string } | null = { id: "u1" };

vi.mock("@/lib/supabase/server", () => ({
  requireUser: async () => ({
    user,
    supabase: {
      from: (table: string) => ({
        insert: async (row: unknown) => {
          inserts.push({ table, row });
          return { error: table === "consents" ? insertError : null };
        },
      }),
    },
  }),
}));

const { acceptConsent } = await import("./actions");

const form = (agree?: string) => {
  const f = new FormData();
  if (agree !== undefined) f.set("agree", agree);
  return f;
};

beforeEach(() => {
  inserts.length = 0;
  insertError = null;
  user = { id: "u1" };
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("acceptConsent", () => {
  it("ticked checkbox ('on') writes consent + audit row and goes home", async () => {
    await expect(acceptConsent(form("on"))).rejects.toThrow("REDIRECT:/");
    expect(inserts.map((i) => i.table)).toEqual(["consents", "audit_log"]);
    expect(inserts[0].row).toMatchObject({ user_id: "u1", version: "v2", ai_processing: true });
  });

  it("unticked checkbox (field absent) asks to tick, writes nothing", async () => {
    await expect(acceptConsent(form())).rejects.toThrow("REDIRECT:/consent?error=unticked");
    expect(inserts).toHaveLength(0);
  });

  it("database failure is reported as a save error, not 'tick the box'", async () => {
    insertError = { code: "PGRST205", message: "table missing" };
    await expect(acceptConsent(form("on"))).rejects.toThrow("REDIRECT:/consent?error=save");
    expect(inserts.map((i) => i.table)).toEqual(["consents"]);
  });

  it("signed-out user is sent to login", async () => {
    user = null;
    await expect(acceptConsent(form("on"))).rejects.toThrow("REDIRECT:/login");
  });
});
