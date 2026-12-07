import type { Confidence, PatternId } from "@altalyst/hookify-detectors";

export type { Confidence, PatternId };

/** A position in the source. Both numbers start at 1. */
export interface SourcePosition {
  /** The line. */
  line: number;
  /** The column. */
  column: number;
}

/** A span of source code, from `start` up to the end of `end`. */
export interface SourceRange {
  /** Where the code starts. */
  start: SourcePosition;
  /** The position just after the last character of the code. */
  end: SourcePosition;
}

/** One place where a hookify hook could replace hand-written code. */
export interface Finding {
  /** The hook that could replace the code, such as `useInterval`. */
  hook: string;
  /** Which pattern was found. */
  pattern: PatternId;
  /** How sure the detector is. */
  confidence: Confidence;
  /** One sentence on what the code does and why the hook fits. */
  reason: string;
  /** The code that the hook would replace. */
  range: SourceRange;
}

/** What {@link detectPatterns} returns. */
export interface DetectResult {
  /** Every finding, in source order. */
  findings: Finding[];
  /** Why the code couldn't be parsed. Set only when `findings` is empty because of it. */
  parseError?: string;
}

/** Options for {@link detectPatterns}. */
export interface DetectOptions {
  /**
   * The file's name, such as `Search.tsx`. Its extension decides whether JSX is
   * parsed. Default is to try JSX with TypeScript, then TypeScript alone.
   */
  filename?: string;
}
