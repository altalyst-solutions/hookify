import { type Node } from "../ast.ts";

/** The hand-written patterns the rule knows. */
export type PatternId =
  | "event-listener-in-effect"
  | "debounced-value-in-effect"
  | "debounced-callback"
  | "timeout-flag-reset"
  | "intersection-observer-in-effect"
  | "match-media-listener"
  | "previous-value-ref";

/** One place where a hookify hook could replace hand-written code. */
export interface Finding {
  /** The code that the hook would replace. */
  node: Node;
  /** Which pattern was found. */
  pattern: PatternId;
  /** The hook that could replace the code, such as `useEventListener`. */
  hook: string;
  /** One sentence on what the code does and why the hook fits. */
  reason: string;
}

/**
 * Every hook the rule can suggest. Tests check that each one is a current
 * export of the library.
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
