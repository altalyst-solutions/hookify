import type { RemovedExport } from "./deprecation-map.ts";

/**
 * The `@altalyst/hookify` exports that are scheduled for removal, or already
 * removed, with what to use instead.
 *
 * The plugin's deprecation map is generated from the library's `@deprecated`
 * tags, which stop existing once the library removes an export. This list is
 * what lets `hookify/no-deprecated-hooks` keep migrating code that still uses
 * a removed name, for people upgrading from an older release, so entries stay
 * here after the removal. The build checks it against the library:
 *
 * - an entry whose export is still there must be deprecated, with the same
 *   replacement, and the library must not have reached `removedIn` yet;
 * - an entry whose export is gone must name a replacement that still exists.
 *
 * When the library deprecates an export with a planned removal version, add an
 * entry here too, and add a plugin changeset.
 */
export const REMOVED_EXPORTS: Readonly<Record<string, RemovedExport>> = {
  useDebounce: {
    kind: "hook",
    replacement: "useDebouncedCallback",
    removedIn: "0.16.0",
  },
  useThrottle: {
    kind: "hook",
    replacement: "useThrottledValue",
    removedIn: "0.16.0",
  },
  UseThrottleOptions: {
    kind: "type",
    replacement: "UseThrottledValueOptions",
    removedIn: "0.16.0",
  },
};
