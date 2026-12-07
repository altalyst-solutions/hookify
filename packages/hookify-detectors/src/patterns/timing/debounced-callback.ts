import type * as ESTree from "estree";

import {
  findAll,
  globalCalls,
  isFunctionNode,
  isInsideComponentOrHook,
  makeFinding,
  referenceKey,
  walk,
} from "../../ast.ts";
import { asEffect } from "../../effects.ts";
import type { Detector, Finding } from "../types.ts";
import { resetsFlag } from "./timers.ts";

/**
 * Finds a function that cancels its pending timer and starts a new one, which
 * is how a debounce is usually written by hand.
 */
export const debouncedCallback: Detector = {
  pattern: "debounced-callback",
  hooks: ["useDebouncedCallback", "useTimeout"],
  detect: (ast) => {
    const findings: Finding[] = [];

    walk(ast, (node, ancestors) => {
      if (!isFunctionNode(node)) return;
      // An effect's own function is the effect detector's job.
      const parent = ancestors.at(-1);
      if (parent && asEffect(parent)?.callback === node) return;

      const clears = globalCalls(node, "clearTimeout", { nested: false });
      const starts = findAll(
        node,
        (child): child is ESTree.AssignmentExpression =>
          child.type === "AssignmentExpression" &&
          child.right.type === "CallExpression" &&
          globalCalls(child, "setTimeout").includes(child.right),
        { nested: false }
      );

      const restarted = clears.flatMap((clear) => {
        const key = clear.arguments[0] && referenceKey(clear.arguments[0]);
        return key === undefined
          ? []
          : starts.filter(
              (start) =>
                referenceKey(start.left) === key &&
                (start.range?.[0] ?? 0) > (clear.range?.[0] ?? 0)
            );
      });
      if (restarted.length === 0) return;

      // Only code inside a component or a hook can use a hook.
      const usable = isInsideComponentOrHook(ancestors);

      // Restarting a timer that only sets state to constants is a flag that
      // resets itself, such as "Copied!" feedback, not a debounce.
      if (
        restarted.every((start) =>
          resetsFlag(start.right as ESTree.CallExpression)
        )
      ) {
        findings.push(
          makeFinding(
            "timeout-flag-reset",
            "useTimeout",
            "medium",
            usable,
            "Restarts a setTimeout that only resets state to a fixed value, such as a temporary flag; useTimeout runs the reset after a delay, restarts it with start and clears it on unmount.",
            node
          )
        );
        return;
      }

      findings.push(
        makeFinding(
          "debounced-callback",
          "useDebouncedCallback",
          "high",
          usable,
          "Clears a pending setTimeout and starts a new one on every call, which is a hand-written debounce; useDebouncedCallback adds cancel, flush and leading or trailing calls.",
          node
        )
      );
    });
    return findings;
  },
};
