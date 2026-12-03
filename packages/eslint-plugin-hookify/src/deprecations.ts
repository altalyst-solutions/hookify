import generated from "./generated/deprecations.json" with { type: "json" };

/** The module whose deprecated exports the rules look for. */
export const HOOKIFY_MODULE = "@altalyst/hookify";

/** One deprecated export and what replaces it. */
export interface Deprecation {
  /** Whether the export is a hook or a type. */
  kind: "hook" | "type";
  /** The export to use instead. */
  replacement: string;
  /** The library version that removes, or removed, it, such as `0.16.0`. */
  removedIn?: string;
  /** `true` when the library no longer exports it. */
  removed?: boolean;
}

/**
 * Every deprecated or removed `@altalyst/hookify` export by name.
 *
 * `scripts/build-deprecations.ts` generates it at build time from the docs
 * pages' front matter, the library's type definitions and the plugin's list of
 * removed exports, so it always matches the library version the plugin was
 * built with.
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
