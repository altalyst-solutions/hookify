import type { Node } from "../ast.ts";
import { eventListenerInEffect } from "./event-listener.ts";
import { intervalInEffect } from "./interval.ts";
import { matchMediaListener } from "./match-media.ts";
import {
  intersectionObserverInEffect,
  resizeObserverInEffect,
} from "./observers.ts";
import { mountedRef, previousValueRef } from "./refs.ts";
import { storageMirroredState } from "./storage.ts";
import {
  debouncedCallback,
  debouncedValueInEffect,
  throttledCallback,
} from "./timing/index.ts";
import type { Detector, Finding, PatternId } from "./types.ts";

export type { Confidence, Detector, Finding, PatternId } from "./types.ts";
export { SUGGESTED_HOOKS } from "./types.ts";

/** Every detector, in the order their findings are produced before sorting. */
export const DETECTORS: readonly Detector[] = [
  eventListenerInEffect,
  intervalInEffect,
  intersectionObserverInEffect,
  resizeObserverInEffect,
  matchMediaListener,
  storageMirroredState,
  debouncedValueInEffect,
  debouncedCallback,
  throttledCallback,
  previousValueRef,
  mountedRef,
];

/** The patterns the `prefer-hookify` rule reports. */
const RULE_PATTERNS: ReadonlySet<PatternId> = new Set([
  "event-listener-in-effect",
  "debounced-value-in-effect",
  "debounced-callback",
  "timeout-flag-reset",
  "intersection-observer-in-effect",
  "match-media-listener",
  "previous-value-ref",
]);

/** Options for {@link detectPatterns}. */
export interface DetectOptions {
  /**
   * Keep only the findings a lint rule can report: the patterns the
   * `prefer-hookify` rule knows, where the whole hand-written shape is there.
   * Default is `false`, which returns every finding, including looser
   * suggestions that need a review.
   */
  onlyExact?: boolean;
}

/**
 * Finds hand-written code that a hookify hook could replace.
 *
 * @param program - The parsed file, as an ESTree tree with `range` on its
 *   nodes.
 * @param options - See {@link DetectOptions}.
 * @returns The findings, in source order.
 */
export const detectPatterns = (
  program: Node,
  options: DetectOptions = {}
): Finding[] => {
  const findings = DETECTORS.flatMap((detector) => detector.detect(program));
  return findings
    .filter(
      ({ exact, pattern }) =>
        !options.onlyExact || (exact && RULE_PATTERNS.has(pattern))
    )
    .sort((a, b) => a.node.range![0] - b.node.range![0]);
};
