/** How the hooks on the index can be ordered. */
export type SortOrder = "default" | "name" | "size";

/**
 * Orders the entries of the hooks index.
 *
 * @param items - The entries, in their default order.
 * @param order - How to order them. `default` keeps the given order, `name`
 *   sorts by label, and `size` sorts by gzipped size with the label breaking
 *   ties.
 * @param sizeOf - Gets the gzipped size of an entry, in bytes.
 * @param labelOf - Gets the label of an entry.
 * @returns A new sorted array, or the given one for `default`.
 */
export const sortHooks = <T>(
  items: T[],
  order: SortOrder,
  sizeOf: (item: T) => number,
  labelOf: (item: T) => string
): T[] =>
  order === "default"
    ? items
    : [...items].sort((a, b) =>
        order === "size"
          ? sizeOf(a) - sizeOf(b) || labelOf(a).localeCompare(labelOf(b))
          : labelOf(a).localeCompare(labelOf(b))
      );
