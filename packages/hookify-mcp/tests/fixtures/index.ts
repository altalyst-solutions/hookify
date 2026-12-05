import { LISTENERS_FIXTURES } from "./listeners.ts";
import { OBSERVERS_FIXTURES } from "./observers.ts";
import { TIMING_FIXTURES } from "./timing.ts";
import { STATE_FIXTURES } from "./state.ts";
import type { Fixtures } from "./types.ts";

export type { Fixtures, Positive, Sample, Summary } from "./types.ts";

/** Positive and negative samples for every detector, by pattern. */
export const FIXTURES: Record<string, Fixtures> = {
  ...LISTENERS_FIXTURES,
  ...OBSERVERS_FIXTURES,
  ...TIMING_FIXTURES,
  ...STATE_FIXTURES,
};
