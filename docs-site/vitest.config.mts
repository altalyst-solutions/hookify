import { defineConfig } from "vitest/config";

/**
 * Tests for the docs site's build-time code and plain logic. Components are
 * not rendered here: they need the Docusaurus runtime, so `pnpm docs:build`
 * is their integration test.
 */
export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.spec.ts"],
  },
});
