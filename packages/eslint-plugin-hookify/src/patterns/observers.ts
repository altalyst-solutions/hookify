import type * as ESTree from "estree";

import { globalCallName, methodCalls, walk } from "../ast.ts";
import { type Effect, noteOtherWork } from "../effects.ts";
import type { Finding } from "./types.ts";

/** Array methods whose callbacks run once for each item. */
const ITERATION_METHODS = new Set([
  "forEach",
  "map",
  "filter",
  "some",
  "every",
  "reduce",
  "flatMap",
]);

/** Statements that repeat. */
const LOOPS = new Set([
  "ForStatement",
  "ForInStatement",
  "ForOfStatement",
  "WhileStatement",
  "DoWhileStatement",
]);

/**
 * Finds the `observe` calls on a variable that are made once, not for every
 * item of a collection. The hook watches one element, so an observer that
 * watches many elements isn't something it replaces.
 *
 * @param effect - The effect.
 * @param name - The observer variable's name.
 * @returns The single-element `observe` calls.
 */
const singleObserveCalls = (
  effect: Effect,
  name: string
): ESTree.CallExpression[] => {
  const found: ESTree.CallExpression[] = [];
  walk(effect.callback, (node, ancestors) => {
    if (
      node.type !== "CallExpression" ||
      node.callee.type !== "MemberExpression" ||
      node.callee.object.type !== "Identifier" ||
      node.callee.object.name !== name ||
      node.callee.property.type !== "Identifier" ||
      node.callee.property.name !== "observe"
    ) {
      return;
    }
    const repeated = ancestors.some(
      (ancestor) =>
        LOOPS.has(ancestor.type) ||
        (ancestor.type === "CallExpression" &&
          ancestor.callee.type === "MemberExpression" &&
          ancestor.callee.property.type === "Identifier" &&
          ITERATION_METHODS.has(ancestor.callee.property.name))
    );
    if (!repeated) found.push(node);
  });
  return found;
};

/**
 * Finds an effect that creates an `IntersectionObserver` for one element and
 * disconnects it in the cleanup.
 *
 * @param effects - Every effect in the file.
 * @returns The findings.
 */
export const intersectionObservers = (effects: Effect[]): Finding[] => {
  const findings: Finding[] = [];
  for (const effect of effects) {
    walk(effect.callback, (node, ancestors) => {
      if (
        node.type !== "NewExpression" ||
        globalCallName(node) !== "IntersectionObserver"
      ) {
        return;
      }
      const parent = ancestors.at(-1);
      if (
        parent?.type !== "VariableDeclarator" ||
        parent.id.type !== "Identifier"
      ) {
        return;
      }
      if (singleObserveCalls(effect, parent.id.name).length === 0) return;
      const cleanedUp =
        methodCalls(effect.callback, "disconnect").length > 0 ||
        methodCalls(effect.callback, "unobserve").length > 0;
      if (!cleanedUp) return;

      findings.push({
        node: effect.call,
        pattern: "intersection-observer-in-effect",
        hook: "useIntersectionObserver",
        reason: noteOtherWork(
          "Creates an IntersectionObserver in an effect and disconnects it in the cleanup; useIntersectionObserver does the same and handles the element ref.",
          effect
        ),
      });
    });
  }
  return findings;
};
