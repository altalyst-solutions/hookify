/** The pattern, hook and confidence of each finding, which is what most tests check. */
export type Summary = [pattern: string, hook: string, confidence: string];

/** A code sample and what the detectors should make of it. */
export interface Sample {
  /** What makes the sample interesting. */
  name: string;
  /** The source. */
  code: string;
}

/** A sample with the findings it should produce. */
export interface Positive extends Sample {
  /** The expected pattern, hook and confidence of each finding. */
  expected: Summary[];
}

/** Samples for one detector. */
export interface Fixtures {
  /** Code the detector should report, with exactly what it should say. */
  positive: Positive[];
  /** Code that looks similar but must not be reported at all. */
  negative: Sample[];
}

/** Positive and negative samples for every detector, by pattern. */
