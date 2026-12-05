import tsParser from "@typescript-eslint/parser";
import { RuleTester } from "eslint";
import { describe, it } from "vitest";

import { preferHookify } from "../src/rules/prefer-hookify.ts";
import {
  INVALID_EVENT_LISTENER,
  VALID_EVENT_LISTENER,
} from "./cases/event-listener.ts";
import { INVALID_MATCH_MEDIA, VALID_MATCH_MEDIA } from "./cases/match-media.ts";
import { INVALID_MIXED } from "./cases/mixed.ts";
import { INVALID_OBSERVERS, VALID_OBSERVERS } from "./cases/observers.ts";
import { INVALID_PARTIAL } from "./cases/partial.ts";
import { INVALID_REFS, VALID_REFS } from "./cases/refs.ts";
import { INVALID_TIMING, VALID_TIMING } from "./cases/timing.ts";

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

/** Parses TypeScript with JSX, which is how most React code is written. */
const tester = new RuleTester({
  languageOptions: {
    parser: tsParser,
    parserOptions: { ecmaFeatures: { jsx: true } },
  },
});

tester.run("prefer-hookify", preferHookify, {
  valid: [
    ...VALID_EVENT_LISTENER,
    ...VALID_TIMING,
    ...VALID_OBSERVERS,
    ...VALID_MATCH_MEDIA,
    ...VALID_REFS,
  ],
  invalid: [
    ...INVALID_PARTIAL,
    ...INVALID_EVENT_LISTENER,
    ...INVALID_TIMING,
    ...INVALID_OBSERVERS,
    ...INVALID_MATCH_MEDIA,
    ...INVALID_REFS,
    ...INVALID_MIXED,
  ],
});
