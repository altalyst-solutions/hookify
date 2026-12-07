import { resolve } from "node:path";

import { defineConfig } from "vite";

import pkg from "./package.json" with { type: "json" };

const root = import.meta.dirname;

/**
 * Bundles the server into one `dist/bin.js`. The detectors live in the
 * private `@altalyst/hookify-detectors` workspace package, which is never
 * published, so they are inlined here. The packages in `dependencies` stay
 * external, so npm installs them as usual.
 */
export default defineConfig({
  build: {
    target: "node22",
    minify: false,
    copyPublicDir: false,
    lib: {
      entry: resolve(root, "src/bin.ts"),
      formats: ["es"],
      fileName: () => "bin.js",
    },
    rollupOptions: {
      external: [
        /^node:/,
        ...Object.keys(pkg.dependencies).map(
          (name) => new RegExp(`^${name}(/|$)`)
        ),
      ],
    },
  },
});
