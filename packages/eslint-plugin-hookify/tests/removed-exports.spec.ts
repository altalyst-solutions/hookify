import tsParser from "@typescript-eslint/parser";
import { RuleTester } from "eslint";
import { describe, it, vi } from "vitest";

import { noDeprecatedHooks } from "../src/rules/no-deprecated-hooks.ts";

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

// The map as it is built after the library has removed the exports: they are
// no longer deprecated in the library, so only the plugin's own list knows them.
vi.mock("../src/deprecations.ts", () => {
  const removed = {
    useDebounce: {
      kind: "hook",
      replacement: "useDebouncedCallback",
      removedIn: "0.16.0",
      removed: true,
    },
    UseThrottleOptions: {
      kind: "type",
      replacement: "UseThrottledValueOptions",
      removedIn: "0.16.0",
      removed: true,
    },
    useLegacy: { kind: "hook", replacement: "useCurrent" },
  } as Record<string, unknown>;
  return {
    HOOKIFY_MODULE: "@altalyst/hookify",
    deprecations: removed,
    findDeprecation: (name: string) =>
      Object.hasOwn(removed, name) ? removed[name] : undefined,
  };
});

const tester = new RuleTester({ languageOptions: { parser: tsParser } });

tester.run("no-deprecated-hooks, for removed exports", noDeprecatedHooks, {
  valid: [
    {
      name: "the replacement, which still exists",
      code: `import { useDebouncedCallback } from "@altalyst/hookify";`,
    },
  ],
  invalid: [
    {
      name: "an export the library no longer has is reported as removed, and fixed",
      code: `
        import { useDebounce } from "@altalyst/hookify";
        useDebounce(fn, 300);
      `,
      errors: [
        {
          messageId: "removed",
          data: {
            name: "useDebounce",
            kind: "hook",
            replacement: "useDebouncedCallback",
            removedIn: "0.16.0",
          },
        },
      ],
      output: `
        import { useDebouncedCallback } from "@altalyst/hookify";
        useDebouncedCallback(fn, 300);
      `,
    },
    {
      name: "a removed type",
      code: `import type { UseThrottleOptions } from "@altalyst/hookify";`,
      errors: [{ messageId: "removed" }],
      output: `import type { UseThrottledValueOptions } from "@altalyst/hookify";`,
    },
    {
      name: "a re-export of a removed export keeps the old name",
      code: `export { useDebounce } from "@altalyst/hookify";`,
      errors: [{ messageId: "removed" }],
      output: `export { useDebouncedCallback as useDebounce } from "@altalyst/hookify";`,
    },
    {
      name: "an export deprecated with no planned version keeps the open-ended message",
      code: `import { useLegacy } from "@altalyst/hookify";`,
      errors: [
        {
          message:
            "'useLegacy' is a deprecated hook and will be removed in a future release. Use 'useCurrent' instead.",
        },
      ],
      output: `import { useCurrent } from "@altalyst/hookify";`,
    },
  ],
});
