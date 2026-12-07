import { readdirSync, readFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";

import { describe, expect, it, vi } from "vitest";

import { hooksData } from "../src/data.ts";
import { DETECTORS, detectPatterns } from "../src/detect/index.ts";
import { FIXTURES, type Summary } from "./fixtures/index.ts";

/** The docs site's demo components, which are real code written with hookify. */
const EXAMPLES_DIR = resolve(
  import.meta.dirname,
  "../../../docs-site/src/hook-examples"
);

/**
 * Runs the detectors on a TSX file.
 *
 * @param code - The source.
 * @param filename - The file name, which decides how it is parsed.
 * @returns The pattern, hook and confidence of every finding.
 */
const summarize = (code: string, filename = "Fixture.tsx"): Summary[] =>
  detectPatterns(code, { filename }).findings.map(
    ({ pattern, hook, confidence }) => [pattern, hook, confidence]
  );

describe("detectors", () => {
  it("has fixtures for every detector and no others", () => {
    expect(Object.keys(FIXTURES).sort()).toEqual(
      DETECTORS.map((detector) => detector.pattern).sort()
    );
  });

  for (const [pattern, { positive, negative }] of Object.entries(FIXTURES)) {
    describe(pattern, () => {
      it("has at least one positive and one negative fixture", () => {
        expect(positive.length).toBeGreaterThan(0);
        expect(negative.length).toBeGreaterThan(0);
      });

      for (const sample of positive) {
        it(`reports ${sample.name}`, () => {
          expect(summarize(sample.code)).toEqual(sample.expected);
        });
      }

      for (const sample of negative) {
        it(`ignores ${sample.name}`, () => {
          expect(summarize(sample.code)).toEqual([]);
        });
      }
    });
  }
});

describe("partial replacements", () => {
  const reasonsOf = (code: string) =>
    detectPatterns(code, { filename: "Fixture.tsx" }).findings.map(
      (finding) => finding.reason
    );

  it("says so when the effect does other work", () => {
    const [reason] = reasonsOf(`
      useEffect(() => {
        onResize();
        window.addEventListener("resize", onResize);
        return () => window.removeEventListener("resize", onResize);
      }, []);`);
    expect(reason).toContain("also does other work");
  });

  it("says so for an interval and an observer", () => {
    const [interval] = reasonsOf(`
      useEffect(() => {
        tick();
        const id = setInterval(tick, 1000);
        return () => clearInterval(id);
      }, []);`);
    const [observer] = reasonsOf(`
      useEffect(() => {
        setReady(true);
        const observer = new IntersectionObserver(onChange);
        observer.observe(ref.current);
        return () => observer.disconnect();
      }, []);`);
    expect(interval).toContain("also does other work");
    expect(observer).toContain("also does other work");
  });

  it("counts a guard with an else branch, and a loop, as other work", () => {
    const withElse = reasonsOf(`
      useEffect(() => {
        if (enabled) { prepare(); } else { reset(); }
        window.addEventListener("resize", onResize);
        return () => window.removeEventListener("resize", onResize);
      }, [enabled]);`);
    const withLoop = reasonsOf(`
      useEffect(() => {
        for (const item of items) register(item);
        window.addEventListener("resize", onResize);
        return () => window.removeEventListener("resize", onResize);
      }, [items]);`);
    expect(withElse[0]).toContain("also does other work");
    expect(withLoop[0]).toContain("also does other work");
  });

  it("stays quiet for a guard that only returns, with or without a block", () => {
    const [block] = reasonsOf(`
      useEffect(() => {
        if (!enabled) { return; }
        window.addEventListener("resize", onResize);
        return () => window.removeEventListener("resize", onResize);
      }, [enabled]);`);
    expect(block).not.toContain("other work");
  });

  it("finds a cleanup that is a function declared by name", () => {
    const [arrow] = reasonsOf(`
      useEffect(() => {
        const id = setInterval(tick, 1000);
        const stop = () => clearInterval(id);
        return stop;
      }, []);`);
    const [declaration] = reasonsOf(`
      useEffect(() => {
        const id = setInterval(tick, 1000);
        function stop() { clearInterval(id); }
        return stop;
      }, []);`);
    expect(arrow).toContain("clears it in the cleanup");
    expect(declaration).toContain("clears it in the cleanup");
  });

  it("stays quiet when the effect only sets up and cleans up", () => {
    const [reason] = reasonsOf(`
      useEffect(() => {
        if (!enabled) return;
        const onKey = () => close();
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
      }, [enabled]);`);
    expect(reason).toBeDefined();
    expect(reason).not.toContain("other work");
  });
});

describe("detector output", () => {
  const hookNames = new Set(hooksData.hooks.map((hook) => hook.name));

  it("only suggests hooks that exist and aren't deprecated", () => {
    for (const detector of DETECTORS) {
      for (const name of detector.hooks) {
        const hook = hooksData.hooks.find((entry) => entry.name === name);
        expect(hookNames.has(name), `${detector.pattern}: ${name}`).toBe(true);
        expect(
          hook?.deprecated,
          `${detector.pattern}: ${name}`
        ).toBeUndefined();
      }
    }
  });

  it("reports only the hooks a detector declares", () => {
    for (const [pattern, { positive }] of Object.entries(FIXTURES)) {
      const detector = DETECTORS.find((entry) => entry.pattern === pattern);
      for (const sample of positive) {
        for (const [, hook] of sample.expected) {
          expect(detector?.hooks, `${pattern}: ${sample.name}`).toContain(hook);
        }
      }
    }
  });

  it("gives every finding a one-sentence reason that names its hook", () => {
    for (const { positive } of Object.values(FIXTURES)) {
      for (const sample of positive) {
        for (const finding of detectPatterns(sample.code, {
          filename: "Fixture.tsx",
        }).findings) {
          expect(finding.reason).not.toContain("\n");
          expect(finding.reason).toContain(finding.hook);
        }
      }
    }
  });

  it("points at the code to replace, counting lines and columns from 1 and ending just after the last character", () => {
    const code = [
      "const A = () => {",
      "  useEffect(() => {",
      "    const id = setInterval(tick, 1000);",
      "    return () => clearInterval(id);",
      "  }, []);",
      "};",
    ].join("\n");

    const [finding] = detectPatterns(code).findings;
    expect(finding.range).toEqual({
      start: { line: 2, column: 3 },
      end: { line: 5, column: 9 },
    });
  });

  it("orders findings by position and keeps several in one file", () => {
    const code = `
      const Panel = ({ query }) => {
        const [debounced, setDebounced] = useState(query);
        const [theme, setTheme] = useState(() => localStorage.getItem("theme"));
        const previous = useRef();
        useEffect(() => {
          previous.current = query;
        });
        useEffect(() => {
          const timer = setTimeout(() => setDebounced(query), 300);
          return () => clearTimeout(timer);
        }, [query]);
        useEffect(() => {
          localStorage.setItem("theme", theme);
        }, [theme]);
        useEffect(() => {
          const id = setInterval(tick, 1000);
          return () => clearInterval(id);
        }, []);
        useEffect(() => {
          window.addEventListener("resize", onResize);
          return () => window.removeEventListener("resize", onResize);
        }, []);
        return <p>{previous.current}</p>;
      };`;

    const { findings } = detectPatterns(code, { filename: "Panel.tsx" });
    expect(findings.map((finding) => finding.pattern)).toEqual([
      "previous-value-ref",
      "debounced-value-in-effect",
      "storage-mirrored-state",
      "interval-in-effect",
      "event-listener-in-effect",
    ]);
    const lines = findings.map((finding) => finding.range.start.line);
    expect(lines).toEqual([...lines].sort((a, b) => a - b));
  });

  it("finds nothing in code that uses the hooks instead", () => {
    const code = `
      import {
        useDebouncedValue,
        useEventListener,
        useInterval,
        useMediaQuery,
        usePersistedState,
        usePrevious,
      } from "@altalyst/hookify";

      export const Panel = ({ query }) => {
        const debounced = useDebouncedValue(query, 300);
        const previous = usePrevious(query);
        const wide = useMediaQuery("(min-width: 600px)");
        const [theme, setTheme] = usePersistedState("theme", "light");
        useEventListener("resize", onResize);
        useInterval(tick, 1000);
        return <p>{debounced}{previous}{String(wide)}{theme}</p>;
      };`;
    expect(summarize(code)).toEqual([]);
  });
});

describe("parsing", () => {
  it("accepts a fragment without a file name, with or without JSX", () => {
    const effect = `
      useEffect(() => {
        const id = setInterval(tick, 1000);
        return () => clearInterval(id);
      }, []);`;

    expect(detectPatterns(effect).findings).toHaveLength(1);
    expect(
      detectPatterns(`const x = <T,>(value: T) => value; ${effect}`).findings
    ).toHaveLength(1);
    expect(
      detectPatterns(`const x = <string>value; ${effect}`).findings
    ).toHaveLength(1);
  });

  it("treats .ts files as TypeScript without JSX", () => {
    const code = `
      export const useTick = (tick: () => void) => {
        useEffect(() => {
          const id = setInterval(tick, 1000);
          return () => clearInterval(id);
        }, [tick]);
        return <number>count;
      };`;
    expect(summarize(code, "use-tick.ts")).toEqual([
      ["interval-in-effect", "useInterval", "high"],
    ]);
  });

  it("parses JSX in .jsx and .js files", () => {
    const code = `
      export const Tick = () => {
        useEffect(() => {
          const id = setInterval(tick, 1000);
          return () => clearInterval(id);
        }, []);
        return <p>tick</p>;
      };`;
    expect(summarize(code, "Tick.jsx")).toHaveLength(1);
    expect(summarize(code, "Tick.js")).toHaveLength(1);
  });

  it("reports code that can't be parsed instead of throwing", () => {
    const result = detectPatterns("const = ;;; {{{", {
      filename: "Broken.tsx",
    });
    expect(result.findings).toEqual([]);
    expect(result.parseError).toEqual(expect.any(String));
    expect(result.parseError).not.toBe("");
  });

  it("returns no findings and no error for empty code", () => {
    expect(detectPatterns("")).toEqual({ findings: [] });
  });

  it("still analyzes code with a recoverable syntax error", () => {
    const code = `
      let x = 1;
      let x = 2;
      useEffect(() => {
        const id = setInterval(tick, 1000);
        return () => clearInterval(id);
      }, []);`;
    expect(detectPatterns(code).findings).toHaveLength(1);
  });

  it("reports code nested too deeply to analyze", () => {
    const depth = 20_000;
    const code = `const x = ${"[".repeat(depth)}${"]".repeat(depth)};`;
    const result = detectPatterns(code);
    expect(result.findings).toEqual([]);
    expect(result.parseError).toEqual(expect.any(String));
  });

  it("orders findings by line, then column, then pattern", () => {
    const { findings } = detectPatterns(`
      useEffect(() => { const a = setInterval(f, 1); return () => clearInterval(a); }, []); useEffect(() => { const b = setInterval(g, 1); return () => clearInterval(b); }, []);
      useEffect(() => {
        const id = setInterval(tick, 1000);
        window.addEventListener("resize", onResize);
        return () => {
          clearInterval(id);
          window.removeEventListener("resize", onResize);
        };
      }, []);`);
    expect(findings.map(({ pattern }) => pattern)).toEqual([
      "interval-in-effect",
      "interval-in-effect",
      "event-listener-in-effect",
      "interval-in-effect",
    ]);
    const [, second] = findings;
    expect(second.range.start.column).toBeGreaterThan(
      findings[0].range.start.column
    );
  });

  it("passes on an error that isn't about nesting", () => {
    const spy = vi.spyOn(DETECTORS[0], "detect").mockImplementation(() => {
      throw new TypeError("a detector bug");
    });
    try {
      expect(() => detectPatterns("const x = 1;")).toThrow("a detector bug");
    } finally {
      spy.mockRestore();
    }
  });

  it("skips overload signatures and abstract methods, which have no body", () => {
    const code = `
      function pick(value: string): string;
      function pick(value: number): number;
      function pick(value: unknown) { return value; }
      abstract class Store {
        abstract load(): void;
        declare helper(): void;
      }
      const Counter = () => {
        const [count, setCount] = useState(0);
        useEffect(() => {
          localStorage.setItem("count", String(count));
        }, [count]);
        return null;
      };`;
    const result = detectPatterns(code, { filename: "Store.ts" });
    expect(result.parseError).toBeUndefined();
    expect(result.findings.map(({ pattern }) => pattern)).toEqual([
      "storage-mirrored-state",
    ]);
  });

  it("reports a long member chain, which parses but is too deep to walk", () => {
    const result = detectPatterns(`x = a${".b".repeat(20_000)};`);
    expect(result.findings).toEqual([]);
    expect(result.parseError).toBe("The code is nested too deeply.");
  });
});

describe("hookify's own demos", () => {
  /**
   * Lists the source files under a directory.
   *
   * @param directory - Where to look.
   * @returns The paths of the `.ts` and `.tsx` files.
   */
  const sourceFiles = (directory: string): string[] =>
    readdirSync(directory, { withFileTypes: true }).flatMap((entry) =>
      entry.isDirectory()
        ? sourceFiles(join(directory, entry.name))
        : /\.tsx?$/.test(entry.name)
          ? [join(directory, entry.name)]
          : []
    );

  /**
   * Demos that hand-write a `setInterval` on purpose: they show how another
   * hook (`useLatest`, `useStableCallback`, `useDocVisible`, `useFrecency`)
   * behaves inside a timer. The suggestion to use `useInterval` is correct for
   * them, so they are listed here rather than treated as noise. Any other
   * finding in a demo needs a look.
   */
  const KNOWN_INTERVALS = [
    "use-doc-visible/ApiPoller.tsx",
    "use-doc-visible/CountdownTimer.tsx",
    "use-doc-visible/EngagementTracker.tsx",
    "use-frecency/LiveDecay.tsx",
    "use-latest/IntervalLogger.tsx",
    "use-stable-callback/SubscribeOnce.tsx",
  ];

  it("only finds the demos that hand-write an interval on purpose", () => {
    const files = sourceFiles(EXAMPLES_DIR);
    expect(files.length).toBeGreaterThan(50);

    const found: [file: string, pattern: string][] = [];
    for (const file of files) {
      const result = detectPatterns(readFileSync(file, "utf8"), {
        filename: file,
      });
      expect(result.parseError, file).toBeUndefined();
      for (const finding of result.findings) {
        found.push([relative(EXAMPLES_DIR, file), finding.pattern]);
      }
    }

    expect(found).toEqual(
      KNOWN_INTERVALS.map((file) => [file, "interval-in-effect"])
    );
  });
});
