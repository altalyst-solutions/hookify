import { detectPatterns as detectWithRule } from "@altalyst/hookify-detectors";
import { parseForESLint } from "@typescript-eslint/parser";
import { describe, expect, it } from "vitest";

import { detectPatterns as detectWithMcp } from "../../hookify-mcp/src/detect/index.ts";
import { FIXTURES } from "../../hookify-mcp/tests/fixtures/index.ts";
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

/**
 * The `suggest_hooks` tool in `@altalyst/hookify-mcp` and the `prefer-hookify`
 * rule each carry their own detectors, because one reads Babel's tree and the
 * other ESLint's. This spec keeps them from drifting apart by running both on
 * the same code.
 */

/** The patterns both tools detect. The MCP server also knows others. */
const SHARED_PATTERNS = new Set([
  "event-listener-in-effect",
  "debounced-value-in-effect",
  "debounced-callback",
  "timeout-flag-reset",
  "intersection-observer-in-effect",
  "match-media-listener",
  "previous-value-ref",
]);

/**
 * Samples where the rule reports nothing and the MCP server does, on purpose.
 * The rule only reports code that is safe to replace and has no review step,
 * while the tool suggests more and says how sure it is. Keyed by sample name.
 */
const RULE_IS_STRICTER: Record<string, string> = {
  "a listener that is never removed":
    "the rule needs the cleanup to be there, the tool reports it with lower confidence",
  "an observer that is never disconnected":
    "the rule needs the cleanup to be there, the tool reports it with lower confidence",
  "a request sent after a delay":
    "the rule only accepts a delayed state setter, the tool also reports other calls",
  "a delayed call that isn't a state setter":
    "the rule only accepts a delayed state setter, the tool also reports other calls",
  "a debounce utility outside any component or hook":
    "the rule reports only inside a component or a hook, where a hook can be used",
  "a debounce utility":
    "the rule reports only inside a component or a hook, where a hook can be used",
  "an effect that does more than store the value":
    "the rule needs the effect to do nothing but store the value",
  "a listener for an event a query list never fires":
    "the rule only treats change subscriptions as matchMedia, the tool reports any",
};

/** A named piece of code to run both tools on. */
interface Sample {
  /** What makes the sample interesting. */
  name: string;
  /** The source. */
  code: string;
}

/** Every sample the two tools' own specs use, with duplicates removed. */
const samples: Sample[] = (() => {
  const all: Sample[] = [
    ...Object.values(FIXTURES).flatMap(({ positive, negative }) => [
      ...positive,
      ...negative,
    ]),
    ...[
      VALID_EVENT_LISTENER,
      INVALID_EVENT_LISTENER,
      VALID_TIMING,
      INVALID_TIMING,
      VALID_OBSERVERS,
      INVALID_OBSERVERS,
      VALID_MATCH_MEDIA,
      INVALID_MATCH_MEDIA,
      VALID_REFS,
      INVALID_REFS,
      INVALID_PARTIAL,
      INVALID_MIXED,
    ]
      .flat()
      .map(({ name, code }) => ({ name: name ?? "", code })),
  ];
  const seen = new Set<string>();
  return all.filter(({ code }) => !seen.has(code) && seen.add(code));
})();

/**
 * Lists what each tool reports for a sample.
 *
 * @param code - The source.
 * @returns The pattern and hook of each finding, sorted, for both tools.
 */
const reportsOf = (code: string) => {
  const summarize = (items: { pattern: string; hook: string }[]) =>
    items
      .filter(({ pattern }) => SHARED_PATTERNS.has(pattern))
      .map(({ pattern, hook }) => `${pattern}: ${hook}`)
      .sort();
  const { ast } = parseForESLint(code, {
    ecmaFeatures: { jsx: true },
    range: true,
    loc: true,
  });
  return {
    tool: summarize(detectWithMcp(code, { filename: "Sample.tsx" }).findings),
    rule: summarize(
      detectWithRule(ast as Parameters<typeof detectWithRule>[0])
    ),
  };
};

describe("detector parity between the MCP server and the ESLint rule", () => {
  it("has samples to compare", () => {
    expect(samples.length).toBeGreaterThan(100);
  });

  it("never reports in the rule what the tool doesn't", () => {
    for (const { name, code } of samples) {
      const { tool, rule } = reportsOf(code);
      expect(tool, name).toEqual(expect.arrayContaining(rule));
    }
  });

  it("reports the same findings, except where the rule is stricter on purpose", () => {
    for (const { name, code } of samples) {
      if (name in RULE_IS_STRICTER) continue;
      const { tool, rule } = reportsOf(code);
      expect(rule, name).toEqual(tool);
    }
  });

  it("reports the same findings when the parser gives no ranges", () => {
    const code = `
      useEffect(() => {
        window.addEventListener("resize", onResize);
        return () => window.removeEventListener("resize", onResize);
      }, []);
      useEffect(() => {
        window.addEventListener("scroll", onScroll);
        return () => window.removeEventListener("scroll", onScroll);
      }, []);`;
    const { ast } = parseForESLint(code, { ecmaFeatures: { jsx: true } });
    const stripRanges = (value: unknown) => {
      if (typeof value !== "object" || value === null) return;
      for (const [key, child] of Object.entries(value)) {
        if (key === "range") delete (value as { range?: unknown }).range;
        else if (key !== "parent") stripRanges(child);
      }
    };
    stripRanges(ast.body);
    const found = detectWithRule(ast as Parameters<typeof detectWithRule>[0]);
    expect(found.map(({ hook }) => hook)).toEqual([
      "useEventListener",
      "useEventListener",
    ]);
  });

  it("lists only differences that still exist", () => {
    const stillDiffers = new Set(
      samples
        .filter(({ code }) => {
          const { tool, rule } = reportsOf(code);
          return tool.length > rule.length;
        })
        .map(({ name }) => name)
    );
    for (const name of Object.keys(RULE_IS_STRICTER)) {
      expect(stillDiffers.has(name), name).toBe(true);
    }
  });
});
