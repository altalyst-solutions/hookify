/** One hook as shown in the homepage category browser. */
export interface CatalogHook {
  /** The hook name, such as `useToggleState`. */
  name: string;
  /** The id of its docs page, such as `hooks/use-toggle-state`. */
  docId: string;
  /** The one-sentence description from the page's front matter. */
  description: string;
  /** The category from the page's front matter, such as `state`. */
  category: string;
}

/** The data written by `.github/scripts/generate-hook-sizes.mjs`. */
export interface HookSizeData {
  /** Gzipped size of the whole package, in bytes. */
  bundle?: number;
  /** Gzipped size of each hook imported on its own, in bytes, by hook name. */
  hooks: Record<string, number>;
}
