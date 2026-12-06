import type * as ESTree from "estree";

import {
  findAll,
  type FunctionNode,
  globalCallName,
  globalCalls,
  isConstant,
  isFunctionNode,
  isInsideComponentOrHook,
  type Node,
  referencedNames,
  referenceKey,
} from "../ast.ts";
import { type Effect } from "../effects.ts";
import type { Finding } from "./types.ts";

/** Matches the name of a React state setter, such as `setQuery`. */
const SETTER_NAME = /^set[A-Z]/;

/**
 * Names the state that a setter updates.
 *
 * @param call - A call to a setter such as `setQuery(...)`.
 * @returns `query`, following the `[query, setQuery]` naming convention, or an
 *   empty string if the callee isn't a name.
 */
const stateNameOf = (call: ESTree.CallExpression): string => {
  if (call.callee.type !== "Identifier") return "";
  const name = call.callee.name.slice(3);
  return name.charAt(0).toLowerCase() + name.slice(1);
};

/**
 * Finds effects that delay copying a value to state until it stops changing:
 * they depend on the value, start a `setTimeout` that passes it to a state
 * setter, and clear the timer in the cleanup.
 *
 * @param effects - Every effect in the file.
 * @returns The findings.
 */
export const debouncedValues = (effects: Effect[]): Finding[] => {
  const findings: Finding[] = [];
  for (const effect of effects) {
    if (effect.deps?.type !== "ArrayExpression") continue;
    if (effect.deps.elements.length === 0) continue;
    if (!effect.cleanup) continue;
    if (globalCalls(effect.cleanup, "clearTimeout").length === 0) continue;

    const deps = referencedNames(effect.deps);
    const debounces = globalCalls(effect.callback, "setTimeout").some(
      (timeout) => {
        const [callback, delay] = timeout.arguments;
        if (!callback || !isFunctionNode(callback)) return false;
        // A delay that depends on a condition, such as `ok ? delay : 0`, only
        // waits sometimes, but useDebouncedValue always waits.
        if (
          delay?.type === "ConditionalExpression" ||
          delay?.type === "LogicalExpression"
        ) {
          return false;
        }
        return findAll(
          callback.body,
          (node): node is ESTree.CallExpression =>
            node.type === "CallExpression"
        ).some((call) => {
          if (
            call.callee.type !== "Identifier" ||
            !SETTER_NAME.test(call.callee.name)
          ) {
            return false;
          }
          const usesDependency = call.arguments.some(
            (argument) =>
              !isConstant(argument) &&
              [...referencedNames(argument)].some((name) => deps.has(name))
          );
          // A setter whose state is also a dependency schedules its own next
          // run, like a countdown, rather than delaying another value.
          return usesDependency && !deps.has(stateNameOf(call));
        });
      }
    );
    if (!debounces) continue;

    findings.push({
      node: effect.call,
      pattern: "debounced-value-in-effect",
      hook: "useDebouncedValue",
      reason:
        "Waits in an effect with setTimeout, clearing it when the value changes, before copying the value to state; useDebouncedValue does exactly that.",
    });
  }
  return findings;
};

/**
 * Checks whether a `setTimeout` callback does nothing but set state to fixed
 * values, which is how a temporary flag is reset.
 *
 * @param timeout - The `setTimeout(...)` call.
 * @returns `true` if every call in the callback is a setter with constant arguments.
 */
const resetsFlag = (timeout: ESTree.CallExpression): boolean => {
  const [callback] = timeout.arguments;
  if (!callback || !isFunctionNode(callback)) return false;
  const calls = findAll(
    callback.body,
    (node): node is ESTree.CallExpression => node.type === "CallExpression"
  );
  return (
    calls.length > 0 &&
    calls.every(
      (call) =>
        call.callee.type === "Identifier" &&
        SETTER_NAME.test(call.callee.name) &&
        call.arguments.every(isConstant)
    )
  );
};

/**
 * Finds a function that cancels its pending timer and starts a new one, which
 * is how a debounce is usually written by hand. Only functions inside a
 * component or a hook count, since only those can use a hook.
 *
 * @param functions - Every function in the file, with its ancestors.
 * @param effectCallbacks - The functions that are effects, which other patterns cover.
 * @returns The findings.
 */
export const debouncedCallbacks = (
  functions: { node: FunctionNode; ancestors: Node[] }[],
  effectCallbacks: Set<Node>
): Finding[] => {
  const findings: Finding[] = [];
  for (const { node, ancestors } of functions) {
    if (effectCallbacks.has(node) || !isInsideComponentOrHook(ancestors))
      continue;

    const clears = globalCalls(node, "clearTimeout", { nested: false });
    const starts = findAll(
      node,
      (child): child is ESTree.AssignmentExpression =>
        child.type === "AssignmentExpression" &&
        child.right.type === "CallExpression" &&
        globalCallName(child.right) === "setTimeout",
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
    if (restarted.length === 0) continue;

    // Restarting a timer that only sets state to constants is a flag that
    // resets itself, such as "Copied!" feedback, not a debounce.
    if (
      restarted.every((start) =>
        resetsFlag(start.right as ESTree.CallExpression)
      )
    ) {
      findings.push({
        node,
        pattern: "timeout-flag-reset",
        hook: "useTimeout",
        reason:
          "Restarts a setTimeout that only resets state to a fixed value, such as a temporary flag; useTimeout runs the reset after a delay, restarts it with start and clears it on unmount.",
      });
      continue;
    }

    findings.push({
      node,
      pattern: "debounced-callback",
      hook: "useDebouncedCallback",
      reason:
        "Clears a pending setTimeout and starts a new one on every call, which is a hand-written debounce; useDebouncedCallback adds cancel, flush and leading or trailing calls.",
    });
  }
  return findings;
};
