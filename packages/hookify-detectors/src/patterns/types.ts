import { type Node } from "../ast.ts";

/** The hand-written patterns the detectors know, one id per detector. */
export type PatternId =
  | "event-listener-in-effect"
  | "interval-in-effect"
  | "intersection-observer-in-effect"
  | "resize-observer-in-effect"
  | "match-media-listener"
  | "storage-mirrored-state"
  | "debounced-value-in-effect"
  | "debounced-callback"
  | "timeout-flag-reset"
  | "throttled-callback"
  | "previous-value-ref"
  | "mounted-ref";

/**
 * How sure a detector is that a hook fits the code it found.
 *
 * - `high`: the whole hand-written pattern is there, including its cleanup.
 * - `medium`: part of it is there, or the hook is one of several that could fit.
 */
export type Confidence = "high" | "medium";

/** One place where a hookify hook could replace hand-written code. */
export interface Finding {
  /** The code that the hook would replace. */
  node: Node;
  /** Which pattern was found. */
  pattern: PatternId;
  /** The hook that could replace the code, such as `useInterval`. */
  hook: string;
  /** How sure the detector is. */
  confidence: Confidence;
  /**
   * Whether the whole hand-written shape is there, with its cleanup, so the
   * hook can replace it without a review. Only findings like that are safe to
   * report as lint errors. A suggestion for an AI agent can be looser.
   */
  exact: boolean;
  /** One sentence on what the code does and why the hook fits. */
  reason: string;
}

/** Finds one kind of hand-written pattern in a parsed file. */
export interface Detector {
  /** The pattern it finds. */
  pattern: PatternId;
  /** Every hook it can suggest, which tests check against the hook data. */
  hooks: readonly string[];
  /**
   * Finds the pattern.
   *
   * @param program - The parsed file.
   * @returns One finding for each place the pattern appears.
   */
  detect(program: Node): Finding[];
}

/**
 * Every hook the `prefer-hookify` rule can suggest. Tests check that each one
 * is a current export of the library.
 */
export const SUGGESTED_HOOKS = [
  "useDebouncedCallback",
  "useDebouncedValue",
  "useEventListener",
  "useIntersectionObserver",
  "useMediaQuery",
  "usePrevious",
  "useTimeout",
] as const;
