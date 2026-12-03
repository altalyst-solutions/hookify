import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

import { defineConfig } from "vite";
import dts from "vite-plugin-dts";

const root = import.meta.dirname;
const outDir = resolve(root, "dist");

/**
 * Builds the plugin as one file per module format, so ESM projects `import`
 * it and CommonJS projects `require` it. The plugin has no runtime
 * dependencies, so nothing is external: the deprecation map and the package's
 * name and version are bundled in as JSON.
 *
 * The entry has only a default export. For CommonJS that makes the bundle
 * `module.exports = plugin`, so `require("@altalyst/eslint-plugin-hookify")`
 * is the plugin itself, as ESLint's own docs show, with no `.default`.
 */
export default defineConfig({
  build: {
    target: "node22",
    minify: false,
    copyPublicDir: false,
    lib: {
      entry: resolve(root, "src/index.ts"),
      formats: ["es", "cjs"],
      fileName: (format) => `index.${format === "es" ? "js" : "cjs"}`,
    },
    rollupOptions: {
      output: { exports: "auto" },
    },
  },
  plugins: [
    dts({
      tsconfigPath: resolve(root, "tsconfig.build.json"),
      bundleTypes: true,
      afterBuild: () => {
        // CommonJS consumers need a `.d.cts` that says the module is
        // `module.exports = plugin`, which is `export =` in a declaration.
        const source = readFileSync(resolve(outDir, "index.d.ts"), "utf8");
        if (!/^export default plugin;$/m.test(source)) {
          throw new Error(
            "dist/index.d.ts no longer ends with `export default plugin;`, so the CommonJS declarations can't be derived from it."
          );
        }
        writeFileSync(
          resolve(outDir, "index.d.cts"),
          source.replace(/^export default plugin;$/m, "export = plugin;")
        );
      },
    }),
  ],
});
