import { createRequire } from "node:module";

import type { ESLint, Linter } from "eslint";

import { ADDITIONAL_EFFECT_HOOKS } from "./effect-hooks.ts";
import { noDeprecatedHooks } from "./rules/no-deprecated-hooks.ts";
import { preferHookify } from "./rules/prefer-hookify.ts";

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
 * - `strict`: `recommended` plus `hookify/prefer-hookify` as a warning, which
 *   suggests hooks for code that does by hand what a hook does. It is separate
 *   because it is opinionated and can't tell when the hand-written version
 *   does something on purpose that the hook doesn't.
 */
type Configs = { recommended: Linter.Config; strict: Linter.Config };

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
 * Add `hookify.configs.strict` instead to also get suggestions for
 * hand-written code that a hook replaces. Or pick the rules yourself:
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
    "prefer-hookify": preferHookify,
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

plugin.configs.strict = {
  ...plugin.configs.recommended,
  name: "hookify/strict",
  rules: {
    ...plugin.configs.recommended.rules,
    "hookify/prefer-hookify": "warn",
  },
};

export default plugin;
