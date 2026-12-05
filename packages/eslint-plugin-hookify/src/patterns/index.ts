import { type FunctionNode, isFunctionNode, type Node, walk } from "../ast.ts";
import { findEffects } from "../effects.ts";
import { eventListeners } from "./event-listener.ts";
import { matchMediaListeners, matchMediaNames } from "./match-media.ts";
import { intersectionObservers } from "./observers.ts";
import { previousValueRefs } from "./refs.ts";
import { debouncedCallbacks, debouncedValues } from "./timing.ts";
import type { Finding } from "./types.ts";

export { type Finding, type PatternId, SUGGESTED_HOOKS } from "./types.ts";

/**
 * Finds hand-written code that a hookify hook could replace.
 *
 * It only reports patterns where the whole hand-written shape is there,
 * including the cleanup, so what it reports is almost always replaceable.
 *
 * @param program - The parsed file.
 * @returns The findings, in source order.
 */
export const detectPatterns = (program: Node): Finding[] => {
  const effects = findEffects(program);
  const effectCallbacks = new Set<Node>(
    effects.map(({ callback }) => callback)
  );

  const functions: { node: FunctionNode; ancestors: Node[] }[] = [];
  walk(program, (node, ancestors) => {
    if (isFunctionNode(node))
      functions.push({ node, ancestors: [...ancestors] });
  });

  return [
    ...eventListeners(effects, matchMediaNames(program)),
    ...debouncedValues(effects),
    ...debouncedCallbacks(functions, effectCallbacks),
    ...intersectionObservers(effects),
    ...matchMediaListeners(program),
    ...previousValueRefs(functions),
  ].sort((a, b) => (a.node.range?.[0] ?? 0) - (b.node.range?.[0] ?? 0));
};
