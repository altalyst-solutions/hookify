import type * as ESTree from "estree";

import {
  findAll,
  type FunctionNode,
  isFunctionNode,
  makeFinding,
  type Node,
  referenceKey,
  walk,
} from "../../ast.ts";
import type { Detector, Finding } from "../types.ts";

/**
 * Checks whether an expression reads the clock with `Date.now()`.
 *
 * @param node - The expression.
 * @returns `true` for `Date.now()`.
 */
const isDateNow = (node: Node): boolean =>
  node.type === "CallExpression" &&
  node.callee.type === "MemberExpression" &&
  node.callee.object.type === "Identifier" &&
  node.callee.object.name === "Date" &&
  node.callee.property.type === "Identifier" &&
  node.callee.property.name === "now";

/**
 * Finds the names a function sets to the current time with
 * `const now = Date.now()`.
 *
 * @param fn - The function.
 * @returns The names.
 */
const clockNames = (fn: FunctionNode): Set<string> => {
  const names = new Set<string>();
  for (const declarator of findAll(
    fn,
    (node): node is Extract<Node, { type: "VariableDeclarator" }> =>
      node.type === "VariableDeclarator",
    { nested: false }
  )) {
    if (
      declarator.id.type === "Identifier" &&
      declarator.init &&
      isDateNow(declarator.init)
    ) {
      names.add(declarator.id.name);
    }
  }
  return names;
};

/**
 * Finds a function that compares the time since its last call with an
 * interval and then records the time again, which is a hand-written throttle.
 */
export const throttledCallback: Detector = {
  pattern: "throttled-callback",
  hooks: ["useRateLimitedCallback"],
  detect: (ast) => {
    const findings: Finding[] = [];

    walk(ast, (node) => {
      if (!isFunctionNode(node)) return;
      const clocks = clockNames(node);
      const isClock = (expression: Node) =>
        isDateNow(expression) ||
        (expression.type === "Identifier" && clocks.has(expression.name));

      const recorded = findAll(
        node.body,
        (child): child is ESTree.AssignmentExpression =>
          child.type === "AssignmentExpression" &&
          child.operator === "=" &&
          isClock(child.right)
      ).map((assignment) => referenceKey(assignment.left));

      const compared = findAll(
        node,
        (child): child is Extract<Node, { type: "BinaryExpression" }> =>
          child.type === "BinaryExpression" &&
          ["<", "<=", ">", ">="].includes(child.operator),
        { nested: false }
      ).some((comparison) => {
        const elapsed = [comparison.left, comparison.right].find(
          (side) => side.type === "BinaryExpression" && side.operator === "-"
        );
        if (elapsed?.type !== "BinaryExpression") return false;
        const last = referenceKey(elapsed.right);
        return (
          isClock(elapsed.left) && last !== undefined && recorded.includes(last)
        );
      });
      if (!compared) return;

      findings.push(
        makeFinding(
          "throttled-callback",
          "useRateLimitedCallback",
          "medium",
          false,
          "Compares Date.now() with the time of the last call and records it again, which is a hand-written throttle; useRateLimitedCallback limits calls per window and can drop or queue the extra ones.",
          node
        )
      );
    });
    return findings;
  },
};
