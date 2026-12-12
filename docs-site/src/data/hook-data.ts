import { useDoc } from "@docusaurus/plugin-content-docs/client";
import { usePluginData } from "@docusaurus/useGlobalData";
import type { HookData, HookEntry } from "@site/src/lib/hook-data";

/** The data of an empty site, used when the plugin has published nothing. */
const NO_DATA: HookData = { hooks: [] };

/**
 * Reads what the `hookify-hook-data` plugin published.
 *
 * @returns Every hook with a docs page, and the size of the whole package.
 */
export const useHookData = (): HookData =>
  (usePluginData("hookify-hook-data") as HookData | undefined) ?? NO_DATA;

/**
 * Lists the hooks that are not deprecated, which is what the homepage, the
 * related hooks and the API page header offer.
 *
 * @returns The hooks, sorted by name.
 */
export const useHookCatalog = (): HookEntry[] =>
  useHookData().hooks.filter((hook) => !hook.deprecated);

/**
 * Looks up the gzipped size of every hook, including deprecated ones.
 *
 * @returns A map from doc id, such as `hooks/use-toggle-state`, to the hook's
 *   size in bytes. It is empty when the sizes were not generated.
 */
export const useHookSizes = (): Record<string, number> =>
  Object.fromEntries(
    useHookData().hooks.flatMap((hook) =>
      hook.size === undefined ? [] : [[hook.docId, hook.size]]
    )
  );

/** The front matter keys the site's components read, checked at runtime. */
export interface DocFrontMatter {
  /** The category of a hook page. */
  category?: string;
  /** Whether a hook page is deprecated. */
  deprecated: boolean;
  /** The names of the hooks a hook page lists as related. */
  related?: string[];
  /** The kind of symbol on a generated API page, such as `function`. */
  apiKind?: string;
  /** The link to the source of the symbol on a generated API page. */
  apiSource?: string;
  /** The `@deprecated` text of the symbol on a generated API page. */
  apiDeprecated?: string;
}

/**
 * Narrows a front matter value to a string.
 *
 * @param value - The value from the front matter.
 * @returns The value, or `undefined` when it is not a string.
 */
const asString = (value: unknown): string | undefined =>
  typeof value === "string" ? value : undefined;

/**
 * Reads the front matter of the current docs page, keeping only the keys the
 * site uses and only values of the expected type.
 *
 * @returns The typed front matter.
 */
export const useDocFrontMatter = (): DocFrontMatter => {
  const { frontMatter } = useDoc();
  const raw = frontMatter as Record<string, unknown>;
  return {
    category: asString(raw.category),
    deprecated: raw.deprecated === true,
    related: Array.isArray(raw.related)
      ? raw.related.filter((name): name is string => typeof name === "string")
      : undefined,
    apiKind: asString(raw.apiKind),
    apiSource: asString(raw.apiSource),
    apiDeprecated: asString(raw.apiDeprecated),
  };
};
