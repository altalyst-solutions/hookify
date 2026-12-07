import {
  DETECTORS,
  detectPatterns as detectInTree,
  type Finding as TreeFinding,
} from "@altalyst/hookify-detectors";
import { parse, type ParserPlugin } from "@babel/parser";
import type { Program } from "estree";

import type { DetectOptions, DetectResult, Finding } from "./types.ts";

export { DETECTORS };
export type * from "./types.ts";

/**
 * Turns a finding on the parsed tree into one with line and column numbers.
 *
 * @param finding - The finding from the shared detectors.
 * @returns The finding, with the range of the code it points at.
 */
const toFinding = (finding: TreeFinding): Finding => {
  const { start, end } = finding.node.loc!;
  return {
    hook: finding.hook,
    pattern: finding.pattern,
    confidence: finding.confidence,
    reason: finding.reason,
    range: {
      start: { line: start.line, column: start.column + 1 },
      end: { line: end.line, column: end.column + 1 },
    },
  };
};

/** Extensions that can't contain JSX, where `<T>value` is a type assertion. */
const NO_JSX = /\.(?:ts|mts|cts)$/i;

/**
 * Parses source code as TypeScript, with JSX where the file name allows it.
 *
 * @param code - The source.
 * @param filename - The file's name, if known.
 * @returns The parsed file. It throws a `SyntaxError` when the code can't be
 *   parsed as TypeScript, with or without JSX.
 */
const parseSource = (code: string, filename: string | undefined): Program => {
  const attempts: ParserPlugin[][] =
    filename === undefined
      ? [["jsx", "typescript"], ["typescript"]]
      : NO_JSX.test(filename)
        ? [["typescript"]]
        : [["jsx", "typescript"]];

  let failure: unknown;
  for (const plugins of attempts) {
    try {
      // The estree plugin gives the same tree shape ESLint uses, which is what
      // the shared detectors read. `ranges` adds the offsets they sort by.
      const { program } = parse(code, {
        sourceType: "module",
        ranges: true,
        plugins: ["estree", ...plugins, "decorators-legacy"],
        errorRecovery: true,
        allowReturnOutsideFunction: true,
        allowAwaitOutsideFunction: true,
        allowUndeclaredExports: true,
      });
      return program as unknown as Program;
    } catch (error) {
      failure ??= error;
    }
  }
  throw failure;
};

/**
 * Finds hand-written code that a hookify hook could replace.
 *
 * The code is parsed, not run, so it can be a whole file or a fragment such as
 * one component. It never throws: code that can't be parsed gives no findings
 * and a `parseError`.
 *
 * @param code - The source code.
 * @param options - See {@link DetectOptions}.
 * @returns The findings in source order, and a `parseError` if the code
 *   couldn't be parsed.
 */
export const detectPatterns = (
  code: string,
  options: DetectOptions = {}
): DetectResult => {
  let program: Program;
  try {
    program = parseSource(code, options.filename);
  } catch (error) {
    return {
      findings: [],
      parseError: error instanceof Error ? error.message : String(error),
    };
  }

  let findings: Finding[];
  try {
    findings = detectInTree(program).map(toFinding);
  } catch (error) {
    // Code nested deeply enough to overflow the stack can't be analyzed.
    if (error instanceof RangeError) {
      return { findings: [], parseError: "The code is nested too deeply." };
    }
    throw error;
  }

  findings.sort(
    (a, b) =>
      a.range.start.line - b.range.start.line ||
      a.range.start.column - b.range.start.column ||
      a.pattern.localeCompare(b.pattern)
  );
  return { findings };
};
