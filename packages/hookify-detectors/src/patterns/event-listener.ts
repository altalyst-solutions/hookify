import type * as ESTree from "estree";

import {
  findAll,
  globalCallName,
  methodCalls,
  type Node,
  rootName,
} from "../ast.ts";
import { type Effect, noteOtherWork } from "../effects.ts";
import type { Finding } from "./types.ts";

/**
 * Finds the names declared in a function that hold objects the code creates
 * itself, such as a `WebSocket`. A hook can't listen on those, because they
 * don't exist until the effect runs.
 *
 * @param root - The effect's function.
 * @returns The variable names.
 */
const createdNames = (root: Node): Set<string> => {
  const names = new Set<string>();
  for (const declarator of findAll(
    root,
    (node): node is ESTree.VariableDeclarator =>
      node.type === "VariableDeclarator"
  )) {
    const { id, init } = declarator;
    if (id.type !== "Identifier" || !init) continue;
    const createsElement =
      init.type === "CallExpression" &&
      init.callee.type === "MemberExpression" &&
      init.callee.property.type === "Identifier" &&
      init.callee.property.name === "createElement";
    if (init.type === "NewExpression" || createsElement) names.add(id.name);
  }
  return names;
};

/**
 * Finds an effect that adds an event listener and removes it in its cleanup.
 *
 * @param effects - Every effect in the file.
 * @param mediaLists - The names that hold a `matchMedia` result.
 * @returns The findings.
 */
export const eventListeners = (
  effects: Effect[],
  mediaLists: Set<string>
): Finding[] => {
  const findings: Finding[] = [];
  for (const effect of effects) {
    const created = createdNames(effect.callback);
    const added = methodCalls(effect.callback, "addEventListener").filter(
      (call) => {
        const { callee } = call;
        if (callee.type !== "MemberExpression") return false;
        const { object } = callee;
        if (object.type === "CallExpression") {
          return globalCallName(object) !== "matchMedia";
        }
        const name = rootName(object);
        return (
          name === undefined || (!created.has(name) && !mediaLists.has(name))
        );
      }
    );
    if (added.length === 0) continue;
    if (methodCalls(effect.callback, "removeEventListener").length === 0)
      continue;

    findings.push({
      node: effect.call,
      pattern: "event-listener-in-effect",
      hook: "useEventListener",
      reason: noteOtherWork(
        "Adds an event listener in an effect and removes it in the cleanup; useEventListener does both and always calls the latest handler.",
        effect
      ),
    });
  }
  return findings;
};
