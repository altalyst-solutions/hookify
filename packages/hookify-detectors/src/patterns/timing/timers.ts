import type * as ESTree from "estree";

import { findAll, isConstant, isFunctionNode } from "../../ast.ts";

/** Matches the name of a React state setter, such as `setQuery`. */
export const SETTER_NAME = /^set[A-Z]/;

/**
 * Lists the calls a `setTimeout` callback makes.
 *
 * @param timeout - The `setTimeout(...)` call.
 * @returns The calls inside its first argument, or none if that isn't a function.
 */
export const callsInTimeout = (
  timeout: ESTree.CallExpression
): ESTree.CallExpression[] => {
  const [callback] = timeout.arguments;
  if (!callback || !isFunctionNode(callback)) return [];
  return findAll(
    callback.body,
    (node): node is ESTree.CallExpression => node.type === "CallExpression"
  );
};

/**
 * Checks whether a `setTimeout` callback does nothing but set state to fixed
 * values, which is how a temporary flag is reset.
 *
 * @param timeout - The `setTimeout(...)` call.
 * @returns `true` if every call in the callback is a setter with constant arguments.
 */
export const resetsFlag = (timeout: ESTree.CallExpression): boolean => {
  const calls = callsInTimeout(timeout);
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
