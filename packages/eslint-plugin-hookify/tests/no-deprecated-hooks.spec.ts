import tsParser from "@typescript-eslint/parser";
import { RuleTester } from "eslint";
import { describe, it } from "vitest";

import { noDeprecatedHooks } from "../src/rules/no-deprecated-hooks.ts";

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

/** Parses TypeScript, so type-only imports and type references are understood. */
const typescript = new RuleTester({
  languageOptions: { parser: tsParser },
});

/** Parses plain JavaScript with ESLint's default parser. */
const javascript = new RuleTester({
  languageOptions: { ecmaVersion: "latest", sourceType: "module" },
});

/**
 * Builds the error that the rule reports for an export that the library has
 * scheduled for removal.
 *
 * @param name - The deprecated name.
 * @param kind - Whether it is a hook or a type.
 * @param replacement - What replaces it.
 * @returns A RuleTester error with the message data.
 */
const deprecated = (
  name: string,
  kind: "hook" | "type",
  replacement: string
) => ({
  messageId: "scheduled" as const,
  data: { name, kind, replacement, removedIn: "0.16.0" },
});

const debounce = (replacement = "useDebouncedCallback") =>
  deprecated("useDebounce", "hook", replacement);
const throttle = () => deprecated("useThrottle", "hook", "useThrottledValue");
const throttleOptions = () =>
  deprecated("UseThrottleOptions", "type", "UseThrottledValueOptions");

typescript.run("no-deprecated-hooks", noDeprecatedHooks, {
  valid: [
    {
      name: "current hooks and types",
      code: `
        import { useDebouncedCallback, useThrottledValue, type UseThrottledValueOptions } from "@altalyst/hookify";
        const d = useDebouncedCallback(fn, 300);
      `,
    },
    {
      name: "the same names from another module",
      code: `
        import { useDebounce, useThrottle } from "./my-hooks";
        import { type UseThrottleOptions } from "other-library";
        useDebounce(fn, 300);
      `,
    },
    {
      name: "a module whose name only starts like the library's",
      code: `
        import { useDebounce } from "@altalyst/hookify-extras";
        import { useThrottle } from "@altalyst/hookify/other";
      `,
    },
    {
      name: "a local function with a deprecated name",
      code: `
        const useDebounce = (fn) => fn;
        useDebounce(fn);
      `,
    },
    {
      name: "a method with a deprecated name on another object",
      code: `
        import { useDebouncedCallback } from "@altalyst/hookify";
        utils.useDebounce(fn);
      `,
    },
    {
      name: "a star re-export",
      code: `export * from "@altalyst/hookify";`,
    },
    {
      name: "a namespace import that uses current exports",
      code: `
        import * as hookify from "@altalyst/hookify";
        hookify.useDebouncedCallback(fn, 300);
        let options: hookify.UseThrottledValueOptions;
      `,
    },
    {
      name: "a namespace import from another module",
      code: `
        import * as utils from "./utils";
        utils.useDebounce(fn);
      `,
    },
    {
      name: "a file with no imports",
      code: `const x = 1;`,
    },
  ],

  invalid: [
    {
      name: "a named hook import and its calls",
      code: `
        import { useDebounce } from "@altalyst/hookify";
        const a = useDebounce(fn, 300);
        const b = useDebounce(fn, 500);
      `,
      errors: [debounce()],
      output: `
        import { useDebouncedCallback } from "@altalyst/hookify";
        const a = useDebouncedCallback(fn, 300);
        const b = useDebouncedCallback(fn, 500);
      `,
    },
    {
      name: "a call in a nested function and in a hook's dependency list",
      code: `
        import { useThrottle } from "@altalyst/hookify";
        const Panel = ({ value }) => {
          const throttled = useThrottle(value, 100);
          const log = () => console.log(useThrottle);
          return throttled;
        };
      `,
      errors: [throttle()],
      output: `
        import { useThrottledValue } from "@altalyst/hookify";
        const Panel = ({ value }) => {
          const throttled = useThrottledValue(value, 100);
          const log = () => console.log(useThrottledValue);
          return throttled;
        };
      `,
    },
    {
      name: "an aliased import changes only the imported name",
      code: `
        import { useDebounce as debounce } from "@altalyst/hookify";
        const d = debounce(fn, 300);
      `,
      errors: [debounce()],
      output: `
        import { useDebouncedCallback as debounce } from "@altalyst/hookify";
        const d = debounce(fn, 300);
      `,
    },
    {
      name: "a type-only import and its type references",
      code: `
        import type { UseThrottleOptions } from "@altalyst/hookify";
        const options: UseThrottleOptions = { leading: true };
        type Wrapped = Partial<UseThrottleOptions>;
      `,
      errors: [throttleOptions()],
      output: `
        import type { UseThrottledValueOptions } from "@altalyst/hookify";
        const options: UseThrottledValueOptions = { leading: true };
        type Wrapped = Partial<UseThrottledValueOptions>;
      `,
    },
    {
      name: "an inline type specifier keeps its type modifier",
      code: `
        import { type UseThrottleOptions } from "@altalyst/hookify";
        let options: UseThrottleOptions;
      `,
      errors: [throttleOptions()],
      output: `
        import { type UseThrottledValueOptions } from "@altalyst/hookify";
        let options: UseThrottledValueOptions;
      `,
    },
    {
      name: "typeof a deprecated hook",
      code: `
        import { useDebounce } from "@altalyst/hookify";
        type Debounce = typeof useDebounce;
      `,
      errors: [debounce()],
      output: `
        import { useDebouncedCallback } from "@altalyst/hookify";
        type Debounce = typeof useDebouncedCallback;
      `,
    },
    {
      name: "a deprecated name that a nested scope shadows isn't renamed there",
      code: `
        import { useDebounce } from "@altalyst/hookify";
        function wrap(useDebounce) {
          return useDebounce();
        }
        useDebounce(fn, 1);
      `,
      errors: [debounce()],
      output: `
        import { useDebouncedCallback } from "@altalyst/hookify";
        function wrap(useDebounce) {
          return useDebounce();
        }
        useDebouncedCallback(fn, 1);
      `,
    },
    {
      name: "a re-export keeps exporting the old name",
      code: `export { useDebounce } from "@altalyst/hookify";`,
      errors: [debounce()],
      output: `export { useDebouncedCallback as useDebounce } from "@altalyst/hookify";`,
    },
    {
      name: "a renamed re-export keeps its new name",
      code: `export { useThrottle as throttle } from "@altalyst/hookify";`,
      errors: [throttle()],
      output: `export { useThrottledValue as throttle } from "@altalyst/hookify";`,
    },
    {
      name: "a type re-export",
      code: `export type { UseThrottleOptions } from "@altalyst/hookify";`,
      errors: [throttleOptions()],
      output: `export type { UseThrottledValueOptions as UseThrottleOptions } from "@altalyst/hookify";`,
    },
    {
      name: "an import that is exported with a shorthand keeps the exported name",
      code: `
        import { useDebounce } from "@altalyst/hookify";
        export { useDebounce };
      `,
      errors: [debounce()],
      output: `
        import { useDebouncedCallback } from "@altalyst/hookify";
        export { useDebouncedCallback as useDebounce };
      `,
    },
    {
      name: "an import used as a shorthand property keeps the property name",
      code: `
        import { useDebounce } from "@altalyst/hookify";
        const hooks = { useDebounce };
      `,
      errors: [debounce()],
      output: `
        import { useDebouncedCallback } from "@altalyst/hookify";
        const hooks = { useDebounce: useDebouncedCallback };
      `,
    },
    {
      name: "a namespace member and a namespace type",
      code: `
        import * as hookify from "@altalyst/hookify";
        const t = hookify.useThrottle(value, 100);
        let options: hookify.UseThrottleOptions;
      `,
      errors: [throttle(), throttleOptions()],
      output: `
        import * as hookify from "@altalyst/hookify";
        const t = hookify.useThrottledValue(value, 100);
        let options: hookify.UseThrottledValueOptions;
      `,
    },
    {
      name: "no fix when the replacement is already imported",
      code: `
        import { useDebounce, useDebouncedCallback } from "@altalyst/hookify";
        useDebounce(fn, 1);
        useDebouncedCallback(fn, 2);
      `,
      errors: [debounce()],
      output: null,
    },
    {
      name: "no fix when a scope that uses the import already declares the replacement",
      code: `
        import { useDebounce } from "@altalyst/hookify";
        const Panel = () => {
          const useDebouncedCallback = 1;
          return useDebounce(fn, 1);
        };
      `,
      errors: [debounce()],
      output: null,
    },
    {
      name: "an aliased import is fixed even when the replacement is imported",
      code: `
        import { useDebouncedCallback, useDebounce as legacy } from "@altalyst/hookify";
        legacy(fn, 1);
      `,
      errors: [debounce()],
      output: `
        import { useDebouncedCallback, useDebouncedCallback as legacy } from "@altalyst/hookify";
        legacy(fn, 1);
      `,
    },
    {
      name: "an import that is never used",
      code: `import { useDebounce } from "@altalyst/hookify";`,
      errors: [debounce()],
      output: `import { useDebouncedCallback } from "@altalyst/hookify";`,
    },
    {
      name: "comments and formatting around the import are kept",
      code: `
        import {
          // the old name
          useDebounce, /* trailing */
          useDebouncedValue,
        } from "@altalyst/hookify";
      `,
      errors: [debounce()],
      output: `
        import {
          // the old name
          useDebouncedCallback, /* trailing */
          useDebouncedValue,
        } from "@altalyst/hookify";
      `,
    },
  ],
});

javascript.run("no-deprecated-hooks (JavaScript)", noDeprecatedHooks, {
  valid: [
    {
      name: "a deprecated name from another module",
      code: `import { useDebounce } from "./hooks"; useDebounce(fn);`,
    },
  ],
  invalid: [
    {
      name: "a named import and a re-export in plain JavaScript",
      code: `
        import { useDebounce } from "@altalyst/hookify";
        export const d = useDebounce(fn, 300);
        export { useThrottle } from "@altalyst/hookify";
      `,
      errors: [debounce(), throttle()],
      output: `
        import { useDebouncedCallback } from "@altalyst/hookify";
        export const d = useDebouncedCallback(fn, 300);
        export { useThrottledValue as useThrottle } from "@altalyst/hookify";
      `,
    },
    {
      name: "a namespace member in plain JavaScript",
      code: `
        import * as hookify from "@altalyst/hookify";
        hookify.useDebounce(fn, 300);
      `,
      errors: [debounce()],
      output: `
        import * as hookify from "@altalyst/hookify";
        hookify.useDebouncedCallback(fn, 300);
      `,
    },
  ],
});
