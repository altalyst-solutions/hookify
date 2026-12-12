/**
 * Converts a hook name to the id of its docs page.
 *
 * @param name - The hook name, such as `useDebouncedValue`.
 * @returns The doc id, such as `hooks/use-debounced-value`.
 */
export const toHookDocId = (name: string): string =>
  `hooks/${name.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase()}`;

/**
 * Finds the guide page a symbol belongs to from the file it is defined in: a
 * symbol defined in `hooks/use-api.ts` belongs to the `useApi` guide, whatever
 * its name is (`ApiError`, `UseApiOptions`, ...).
 *
 * @param sourceUrl - The link to the source line, from the front matter.
 * @returns The id of the guide page, such as `hooks/use-api`, or `undefined`.
 */
export const guideIdFromSource = (sourceUrl: string): string | undefined => {
  const file = /\/hooks\/(use-[a-z0-9-]+)\.ts(?:#|$)/.exec(sourceUrl)?.[1];
  return file ? `hooks/${file}` : undefined;
};

/**
 * Lists the hook names an API symbol could belong to: `UseCooldownOptions` and
 * `UseCooldownReturn` belong to `useCooldown`, and `UseEventListener` to
 * `useEventListener`.
 *
 * @param symbol - The name of the symbol, such as `UseCooldownOptions`.
 * @returns The candidate hook names, most specific first.
 */
export const hookNameCandidates = (symbol: string): string[] => {
  const stripped = /^Use(.+?)(Options|Return|Result|Controls)$/.exec(symbol);
  return [
    ...(stripped ? [`use${stripped[1]}`] : []),
    `${symbol.charAt(0).toLowerCase()}${symbol.slice(1)}`,
  ].filter((name) => /^use[A-Z]/.test(name));
};
