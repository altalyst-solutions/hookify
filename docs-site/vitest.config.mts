import path from "node:path";

import { defineConfig } from "vitest/config";

/**
 * Tests for the docs site's build-time code and plain logic. Components are
 * not rendered here: they need the Docusaurus runtime, so `pnpm docs:build`
 * is their integration test.
 */
export default defineConfig({
  resolve: {
    // The same alias as in tsconfig.json and in Docusaurus's webpack config.
    alias: { "@site": path.resolve(import.meta.dirname) },
  },
  test: {
    environment: "node",
    include: ["tests/**/*.spec.ts"],
    coverage: {
      provider: "v8",
      include: ["plugins/**/*.{ts,mjs}", "src/lib/**/*.{ts,mjs}"],
      exclude: [
        // A plain object of options, with nothing to run.
        "plugins/typedoc/options.ts",
        // The typedoc theme class only runs inside a typedoc render, which the
        // docs build does; the tokenizer it uses is in type-tokens.mjs, which is
        // covered.
        "plugins/typedoc/signature-theme.mjs",
        // An empty file that stands in for the library build in the demos.
        "plugins/demo-source/empty.js",
      ],
      reporter: ["text", "json-summary"],
      // The same per-file thresholds as the library.
      thresholds: {
        perFile: true,
        lines: 95,
        statements: 95,
        functions: 95,
        branches: 90,
      },
    },
  },
});
