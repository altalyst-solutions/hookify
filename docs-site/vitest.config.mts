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
    alias: { "@site": path.resolve(__dirname) },
  },
  test: {
    environment: "node",
    include: ["tests/**/*.spec.ts"],
  },
});
