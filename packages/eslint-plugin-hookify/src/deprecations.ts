import generated from "./generated/deprecations.json" with { type: "json" };

/** The module whose deprecated exports the rules look for. */
export const HOOKIFY_MODULE = "@altalyst/hookify";

/** One deprecated export and what replaces it. */
export interface Deprecation {
  /** Whether the export is a hook or a type. */
  kind: "hook" | "type";
  /** The export to use instead. */
  replacement: string;
}

/**
 * Every deprecated `@altalyst/hookify` export by name.
 *
 * `scripts/build-deprecations.ts` generates it at build time from the docs
 * pages' front matter and the library's type definitions, so it always matches
 * the library version the plugin was built with.
 */
export const deprecations: Readonly<Record<string, Deprecation>> =
  generated.deprecated as Record<string, Deprecation>;

/**
 * Looks up an export that the library deprecated.
 *
 * @param name - An exported name, such as `useDebounce`.
 * @returns Its replacement, or `undefined` if it isn't deprecated.
 */
export const findDeprecation = (name: string): Deprecation | undefined =>
  Object.hasOwn(deprecations, name) ? deprecations[name] : undefined;
