import { writeFileSync } from "node:fs";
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
      afterBuild: (emittedFiles) => {
        // The bundled declarations are one file, but its name depends on the
        // version of vite-plugin-dts: some use the `types` path from
        // package.json (`index.d.cts`), others always use `index.d.ts`. So
        // take its content from the plugin and write both files here.
        const [source, ...others] = emittedFiles.values();
        if (source === undefined || others.length > 0) {
          throw new Error(
            `Expected one bundled declaration file, but got ${emittedFiles.size}.`
          );
        }
        if (!/^export default plugin;$/m.test(source)) {
          throw new Error(
            "The bundled declarations no longer end with `export default plugin;`, so the CommonJS declarations can't be derived from them."
          );
        }
        writeFileSync(resolve(outDir, "index.d.ts"), source);
        // CommonJS consumers need a `.d.cts` that says the module is
        // `module.exports = plugin`, which is `export =` in a declaration.
        writeFileSync(
          resolve(outDir, "index.d.cts"),
          source.replace(/^export default plugin;$/m, "export = plugin;")
        );
      },
    }),
  ],
});
