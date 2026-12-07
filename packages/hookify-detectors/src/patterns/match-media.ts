import type * as ESTree from "estree";

import {
  findAll,
  globalCallName,
  makeFinding,
  methodCalls,
  nearestFunction,
  type Node,
  referenceKey,
  rootName,
  walk,
} from "../ast.ts";
import type { Detector, Finding } from "./types.ts";

/** Methods that subscribe to a `MediaQueryList`, the current and the deprecated one. */
const SUBSCRIBE_METHODS = ["addEventListener", "addListener"];

/**
 * Finds the variables and refs that hold the result of `matchMedia(...)`.
 *
 * @param program - The parsed file.
 * @returns The names they start with, such as `query` for `const query = ...`
 *   and `media` for `media.current = ...`. The event listener detector uses it
 *   to leave these subscriptions to {@link matchMediaListener}.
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
 * @param changeOnly - Only count subscriptions to `change` events.
 * @returns `true` when it calls `addEventListener` or `addListener` on it, or
 *   assigns `onchange`.
 */
const subscribesTo = (scope: Node, key: string, changeOnly: boolean): boolean =>
  SUBSCRIBE_METHODS.some((method) =>
    methodCalls(scope, method).some(
      (call) =>
        call.callee.type === "MemberExpression" &&
        referenceKey(call.callee.object) === key &&
        (!changeOnly || isChangeSubscription(call))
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

/** The hand-written `matchMedia` subscription that `useMediaQuery` replaces. */
export const matchMediaListener: Detector = {
  pattern: "match-media-listener",
  hooks: ["useMediaQuery"],
  detect: (program) => {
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
      let exact = false;

      if (parent?.type === "MemberExpression" && parent.object === node) {
        const grandparent = ancestors.at(-2);
        subscribes =
          !parent.computed &&
          parent.property.type === "Identifier" &&
          SUBSCRIBE_METHODS.includes(parent.property.name);
        exact =
          subscribes &&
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
          const scope = nearestFunction(ancestors) ?? program;
          subscribes = subscribesTo(scope, key, false);
          exact = subscribes && subscribesTo(scope, key, true);
        }
      }

      if (subscribes) {
        findings.push(
          makeFinding(
            "match-media-listener",
            "useMediaQuery",
            "high",
            exact,
            "Subscribes to a matchMedia query by hand; useMediaQuery returns whether it matches, updates on change and is safe to hydrate.",
            node
          )
        );
      }
    });
    return findings;
  },
};
