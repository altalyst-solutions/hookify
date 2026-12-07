import { defineConfig } from "vitest/config";

/**
 * The detectors have no tests of their own. The MCP server's detector spec
 * and the ESLint rule's spec are what exercise them, each through its own
 * parser, so this runs both to measure how much of the detectors they cover.
 * The root is the `packages` folder so those specs can be listed.
 */
export default defineConfig({
  root: "..",
  test: {
    environment: "node",
    include: [
      "hookify-mcp/tests/detect.spec.ts",
      "eslint-plugin-hookify/tests/prefer-hookify.spec.ts",
    ],
    coverage: {
      provider: "v8",
      include: ["hookify-detectors/src/**/*.ts"],
      exclude: ["hookify-detectors/src/index.ts"],
      reporter: ["text", "json-summary"],
      thresholds: {
        perFile: true,
        lines: 90,
        statements: 90,
        functions: 90,
        branches: 80,
      },
    },
  },
});
