import { createRequire } from "node:module";

import type { ESLint, Linter } from "eslint";

import { ADDITIONAL_EFFECT_HOOKS } from "./effect-hooks.ts";
import { noDeprecatedHooks } from "./rules/no-deprecated-hooks.ts";

export { ADDITIONAL_EFFECT_HOOKS } from "./effect-hooks.ts";

/** This package's name and version, reported to ESLint in the plugin's `meta`. */
const { name, version } = createRequire(import.meta.url)("../package.json") as {
  name: string;
  version: string;
};

/**
 * The configs the plugin offers. It is a type alias rather than an interface
 * so it is assignable to ESLint's `Record<string, Config>`.
 *
 * - `recommended`: what most projects want. `hookify/no-deprecated-hooks` as a
 *   warning, and `react-hooks/exhaustive-deps` taught that `useEffectAfterMount`
 *   and `useIsomorphicLayoutEffect` take a dependency array.
 */
type Configs = { recommended: Linter.Config };

/**
 * The ESLint plugin for `@altalyst/hookify`.
 *
 * Add the recommended config to a flat config, after the one from
 * `eslint-plugin-react-hooks` if you use it:
 *
 * ```js
 * import hookify from "@altalyst/eslint-plugin-hookify";
 * import reactHooks from "eslint-plugin-react-hooks";
 *
 * export default [
 *   reactHooks.configs.flat.recommended,
 *   hookify.configs.recommended,
 * ];
 * ```
 *
 * Or pick the rules yourself:
 *
 * ```js
 * export default [
 *   {
 *     plugins: { hookify },
 *     rules: { "hookify/no-deprecated-hooks": "error" },
 *   },
 * ];
 * ```
 */
const plugin = {
  meta: { name, version },
  rules: {
    "no-deprecated-hooks": noDeprecatedHooks,
  },
  configs: {} as Configs,
} satisfies ESLint.Plugin;

plugin.configs.recommended = {
  name: "hookify/recommended",
  plugins: { hookify: plugin },
  rules: {
    "hookify/no-deprecated-hooks": "warn",
  },
  // `eslint-plugin-react-hooks` 6 and later reads this setting, so nothing has
  // to be registered here: projects that don't use that plugin are unaffected,
  // and a project that sets its own `additionalHooks` option keeps it.
  settings: {
    "react-hooks": { additionalEffectHooks: ADDITIONAL_EFFECT_HOOKS },
  },
};

export default plugin;
