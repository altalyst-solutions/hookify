import {
  type FunctionNode,
  isConstant,
  isFunctionNode,
  type Node,
  refAssignments,
  referenceKey,
  refsOf,
  walk,
} from "../ast.ts";
import { effectsOf } from "../effects.ts";
import type { Finding } from "./types.ts";

/**
 * Checks whether a function reads `ref.current` while it renders, which means
 * outside any function nested in it, and not as the target of an assignment.
 *
 * @param fn - The component or custom hook.
 * @param name - The ref's variable name.
 * @returns `true` when the render reads the ref.
 */
const readsDuringRender = (fn: FunctionNode, name: string): boolean => {
  let reads = false;
  walk(fn, (node, ancestors) => {
    if (node !== fn && isFunctionNode(node)) return false;
    if (
      node.type !== "MemberExpression" ||
      referenceKey(node) !== `${name}.current`
    ) {
      return;
    }
    const parent = ancestors.at(-1);
    if (parent?.type === "AssignmentExpression" && parent.left === node) return;
    reads = true;
  });
  return reads;
};

/**
 * Finds a ref that an effect does nothing but set to a variable and that the
 * render reads, which is how "the value from the last render" is written by
 * hand.
 *
 * @param functions - Every function in the file, with its ancestors.
 * @returns The findings.
 */
export const previousValueRefs = (
  functions: { node: FunctionNode; ancestors: Node[] }[]
): Finding[] => {
  const findings: Finding[] = [];
  for (const { node } of functions) {
    const refs = refsOf(node);
    if (refs.length === 0) continue;

    for (const effect of effectsOf(node)) {
      const statements =
        effect.callback.body.type === "BlockStatement"
          ? effect.callback.body.body
          : [effect.callback.body];

      for (const { name } of refs) {
        const assignments = refAssignments(effect.callback, name, {
          nested: false,
        }).filter((assignment) => !isConstant(assignment.right));
        if (assignments.length !== 1 || statements.length !== 1) continue;
        if (!readsDuringRender(node, name)) continue;

        findings.push({
          node: effect.call,
          pattern: "previous-value-ref",
          hook: "usePrevious",
          reason:
            "Stores a value in a ref in an effect and reads the ref while rendering to get the previous value; usePrevious does that without the ref bookkeeping.",
        });
      }
    }
  }
  return findings;
};
