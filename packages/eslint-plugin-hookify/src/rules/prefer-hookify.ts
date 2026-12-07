import { detectPatterns } from "@altalyst/hookify-detectors";
import type { Rule } from "eslint";
import type * as ESTree from "estree";

/** Where the hooks' pages are on the docs site. */
const DOCS_BASE_URL = "https://altalyst-solutions.github.io/hookify/hooks/";

/**
 * Turns a hook name into its docs page slug.
 *
 * @param name - The hook name, such as `useDebouncedValue`.
 * @returns The slug, such as `use-debounced-value`.
 */
const toSlug = (name: string) =>
  name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);

/**
 * Suggests a `@altalyst/hookify` hook where code does by hand what the hook
 * does.
 *
 * It reports only, without a fix: replacing hand-written code with a hook
 * changes its details, such as when it runs and what it returns, so someone
 * should decide. It recognizes an event listener added in an effect, a
 * debounce written with `setTimeout`, an `IntersectionObserver` created in an
 * effect, a `matchMedia` subscription, and the ref that holds the previous
 * value. It only reports when the whole pattern is there, including its
 * cleanup.
 */
export const preferHookify: Rule.RuleModule = {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Suggest @altalyst/hookify hooks where code does by hand what a hook already does.",
    },
    schema: [],
    messages: {
      preferHook: "{{reason}} See {{url}}.",
    },
  },

  create(context) {
    return {
      Program(program: ESTree.Program) {
        for (const finding of detectPatterns(program, { onlyExact: true })) {
          context.report({
            node: finding.node,
            messageId: "preferHook",
            data: {
              reason: finding.reason,
              url: `${DOCS_BASE_URL}${toSlug(finding.hook)}`,
            },
          });
        }
      },
    };
  },
};
