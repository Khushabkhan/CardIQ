import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  // server-only throws outside the React server build; tests run in plain Node.
  resolve: { alias: { "@": path.resolve(__dirname, "."), "server-only": path.resolve(__dirname, "test/empty.ts") } },
  test: { include: ["**/*.test.ts"], exclude: ["node_modules/**"] },
});
