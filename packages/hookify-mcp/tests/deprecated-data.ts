import { findHook, hooksData } from "../src/data.ts";
import type { HooksData } from "../src/types.ts";

/**
 * The generated data plus one made-up deprecated hook, `useLegacyDebounce`,
 * that points at `useDebouncedCallback`. The library has no deprecated hooks
 * at the moment, so this is what exercises the server's handling of them.
 */
export const dataWithDeprecatedHook: HooksData = {
  ...hooksData,
  hooks: [
    ...hooksData.hooks,
    {
      ...findHook("useDebouncedCallback")!,
      name: "useLegacyDebounce",
      slug: "use-legacy-debounce",
      description: "Deprecated alias of useDebouncedCallback.",
      deprecated: {
        replacedBy: "useDebouncedCallback",
        note: "Renamed to useDebouncedCallback.",
      },
    },
  ].sort((a, b) => a.name.localeCompare(b.name)),
};
