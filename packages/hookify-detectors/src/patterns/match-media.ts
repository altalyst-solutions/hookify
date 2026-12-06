import type * as ESTree from "estree";

import {
  findAll,
  globalCallName,
  isFunctionNode,
  methodCalls,
  type Node,
  referenceKey,
  rootName,
  walk,
} from "../ast.ts";
import type { Finding } from "./types.ts";

/** Methods that subscribe to a `MediaQueryList`, the current and the deprecated one. */
const SUBSCRIBE_METHODS = ["addEventListener", "addListener"];

/**
 * Finds the variables that hold the result of `matchMedia(...)`.
 *
 * @param program - The parsed file.
 * @returns The names they start with, such as `query` for `const query = ...`
 *   and `media` for `media.current = ...`, so the event listener pattern leaves
 *   these subscriptions to the `matchMedia` one.
 */
export const matchMediaNames = (program: Node): Set<string> => {
  const names = new Set<string>();
  walk(program, (node) => {
    if (
      node.type === "VariableDeclarator" &&
      node.id.type === "Identifier" &&
      node.init?.type === "CallExpression" &&
      globalCallName(node.init) === "matchMedia"
    ) {
      names.add(node.id.name);
    } else if (
      node.type === "AssignmentExpression" &&
      node.right.type === "CallExpression" &&
      globalCallName(node.right) === "matchMedia"
    ) {
      const name = rootName(node.left);
      if (name !== undefined) names.add(name);
    }
  });
  return names;
};

/**
 * Checks whether a subscription call is for `change` events, the only ones a
 * media query list fires.
 *
 * @param call - The `addEventListener` or `addListener` call.
 * @returns `false` when it names another event type.
 */
const isChangeSubscription = (call: ESTree.CallExpression): boolean => {
  const [type] = call.arguments;
  return !(type?.type === "Literal" && type.value !== "change");
};

/**
 * Checks whether code subscribes to a `MediaQueryList` held in a variable or a
 * ref.
 *
 * @param scope - The code to look in.
 * @param key - How the code refers to it, such as `query` or `media.current`.
 * @returns `true` when it subscribes to `change` events on it, or assigns
 *   `onchange`.
 */
const subscribesTo = (scope: Node, key: string): boolean =>
  SUBSCRIBE_METHODS.some((method) =>
    methodCalls(scope, method).some(
      (call) =>
        call.callee.type === "MemberExpression" &&
        referenceKey(call.callee.object) === key &&
        isChangeSubscription(call)
    )
  ) ||
  findAll(
    scope,
    (node): node is ESTree.AssignmentExpression =>
      node.type === "AssignmentExpression" &&
      node.left.type === "MemberExpression" &&
      referenceKey(node.left.object) === key &&
      node.left.property.type === "Identifier" &&
      node.left.property.name === "onchange"
  ).length > 0;

/**
 * Finds a `matchMedia` query that is subscribed to by hand.
 *
 * @param program - The parsed file.
 * @returns The findings.
 */
export const matchMediaListeners = (program: Node): Finding[] => {
  const findings: Finding[] = [];
  walk(program, (node, ancestors) => {
    if (
      node.type !== "CallExpression" ||
      globalCallName(node) !== "matchMedia"
    ) {
      return;
    }
    const parent = ancestors.at(-1);
    let subscribes = false;

    if (parent?.type === "MemberExpression" && parent.object === node) {
      const grandparent = ancestors.at(-2);
      subscribes =
        !parent.computed &&
        parent.property.type === "Identifier" &&
        SUBSCRIBE_METHODS.includes(parent.property.name) &&
        grandparent?.type === "CallExpression" &&
        isChangeSubscription(grandparent);
    } else {
      let key: string | undefined;
      if (
        parent?.type === "VariableDeclarator" &&
        parent.id.type === "Identifier"
      ) {
        key = parent.id.name;
      } else if (parent?.type === "AssignmentExpression") {
        key = referenceKey(parent.left);
      }
      if (key !== undefined) {
        const scope = ancestors.findLast(isFunctionNode) ?? program;
        subscribes = subscribesTo(scope, key);
      }
    }

    if (subscribes) {
      findings.push({
        node,
        pattern: "match-media-listener",
        hook: "useMediaQuery",
        reason:
          "Subscribes to a matchMedia query by hand; useMediaQuery returns whether it matches, updates on change and is safe to hydrate.",
      });
    }
  });
  return findings;
};
