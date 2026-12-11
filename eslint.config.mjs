import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Only lib/parser/index.ts may import the mock parser; everything else uses `parser`.
  {
    files: ["**/*.{ts,tsx}"],
    ignores: ["lib/parser/index.ts", "lib/parser/mock.ts", "**/*.test.ts"],
    rules: {
      "no-restricted-imports": ["error", {
        patterns: [{
          group: ["**/parser/mock", "**/parser/fixtures/*"],
          message: "Import `parser` from @/lib/parser instead.",
        }],
      }],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
