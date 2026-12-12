/** One hook, as the site's pages and components need it. */
export interface HookEntry {
  /** The hook name, such as `useToggleState`. */
  name: string;
  /** The id of its docs page, such as `hooks/use-toggle-state`. */
  docId: string;
  /** The one-sentence description from the page's front matter. */
  description: string;
  /** The category from the page's front matter, such as `state`. */
  category: string;
  /** Whether the page is marked `deprecated` in its front matter. */
  deprecated: boolean;
  /**
   * The gzipped size of the hook imported on its own, in bytes. Missing when
   * the sizes were not generated.
   */
  size?: number;
}

/** The data the `hookify-hook-data` plugin publishes to the browser. */
export interface HookData {
  /** Every hook that has a docs page, sorted by name. */
  hooks: HookEntry[];
  /**
   * The gzipped size of the whole package, in bytes. Missing when the sizes
   * were not generated.
   */
  bundle?: number;
}

/** The data written by `.github/scripts/generate-hook-sizes.mjs`. */
export interface HookSizeFile {
  /** Gzipped size of the whole package, in bytes. */
  bundle?: number;
  /** Gzipped size of each hook imported on its own, in bytes, by hook name. */
  hooks: Record<string, number>;
}
