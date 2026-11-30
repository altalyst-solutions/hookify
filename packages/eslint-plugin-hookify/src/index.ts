import { createRequire } from "node:module";

import type { ESLint } from "eslint";

import { noDeprecatedHooks } from "./rules/no-deprecated-hooks.ts";

/** This package's name and version, reported to ESLint in the plugin's `meta`. */
const { name, version } = createRequire(import.meta.url)("../package.json") as {
  name: string;
  version: string;
};

/**
 * The ESLint plugin for `@altalyst/hookify`.
 *
 * Use it in a flat config:
 *
 * ```js
 * import hookify from "@altalyst/eslint-plugin-hookify";
 *
 * export default [
 *   {
 *     plugins: { hookify },
 *     rules: { "hookify/no-deprecated-hooks": "warn" },
 *   },
 * ];
 * ```
 */
const plugin = {
  meta: { name, version },
  rules: {
    "no-deprecated-hooks": noDeprecatedHooks,
  },
} satisfies ESLint.Plugin;

export default plugin;
