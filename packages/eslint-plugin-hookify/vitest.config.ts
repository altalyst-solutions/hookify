import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.spec.ts"],
    coverage: {
      provider: "v8",
      // The detectors live in a workspace package, but they are this
      // plugin's code once bundled, so they count here.
      allowExternal: true,
      include: ["src/**/*.ts", "../hookify-detectors/src/**/*.ts"],
      // Generated data holds no logic, and the bin only starts the server.
      exclude: ["src/generated/**"],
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
