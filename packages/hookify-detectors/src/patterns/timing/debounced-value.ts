import type * as ESTree from "estree";

import {
  globalCalls,
  isConstant,
  makeFinding,
  referencedNames,
} from "../../ast.ts";
import { findEffects } from "../../effects.ts";
import type { Detector, Finding } from "../types.ts";
import { SETTER_NAME } from "./timers.ts";
import { callsInTimeout } from "./timers.ts";

/**
 * Names the state that a setter updates.
 *
 * @param call - A call to a setter such as `setQuery(...)`.
 * @returns `query`, following the `[query, setQuery]` naming convention, or
 *   an empty string if the callee isn't a name.
 */
const stateNameOf = (call: ESTree.CallExpression): string => {
  if (call.callee.type !== "Identifier") return "";
  const name = call.callee.name.slice(3);
  return name.charAt(0).toLowerCase() + name.slice(1);
};

/**
 * Finds effects that delay an update until a value stops changing: they depend
 * on a value, start a `setTimeout` that uses it, and clear the timer in the
 * cleanup.
 */
export const debouncedValueInEffect: Detector = {
  pattern: "debounced-value-in-effect",
  hooks: ["useDebouncedValue"],
  detect: (ast) => {
    const findings: Finding[] = [];

    for (const effect of findEffects(ast)) {
      if (effect.deps?.type !== "ArrayExpression") continue;
      if (effect.deps.elements.length === 0) continue;
      if (!effect.cleanup) continue;
      if (globalCalls(effect.cleanup, "clearTimeout").length === 0) continue;

      const deps = referencedNames(effect.deps);
      const timeouts = globalCalls(effect.callback, "setTimeout");

      let confidence: "high" | "medium" | undefined;
      for (const timeout of timeouts) {
        // A delay that depends on a condition, such as `ok ? delay : 0`, only
        // waits sometimes, but useDebouncedValue always waits.
        const [, delay] = timeout.arguments;
        if (
          delay?.type === "ConditionalExpression" ||
          delay?.type === "LogicalExpression"
        ) {
          continue;
        }
        for (const call of callsInTimeout(timeout)) {
          const usesDependency = call.arguments.some(
            (argument) =>
              !isConstant(argument) &&
              [...referencedNames(argument)].some((name) => deps.has(name))
          );
          if (!usesDependency) continue;
          const isSetter =
            call.callee.type === "Identifier" &&
            SETTER_NAME.test(call.callee.name);
          // A setter whose state is also a dependency schedules its own next
          // run, like a countdown, rather than delaying another value.
          if (isSetter && deps.has(stateNameOf(call))) continue;
          if (isSetter) confidence = "high";
          else confidence ??= "medium";
        }
      }
      if (!confidence) continue;

      findings.push(
        makeFinding(
          "debounced-value-in-effect",
          "useDebouncedValue",
          confidence,
          confidence === "high",
          confidence === "high"
            ? "Waits in an effect with setTimeout, clearing it when the value changes, before copying the value to state; useDebouncedValue does exactly that."
            : "Waits in an effect with setTimeout, clearing it when the value changes, before acting on the value; useDebouncedValue gives you the settled value to run the effect on.",
          effect.call
        )
      );
    }
    return findings;
  },
};
