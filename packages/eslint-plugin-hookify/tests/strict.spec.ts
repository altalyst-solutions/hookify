import { readdirSync } from "node:fs";
import { join, relative, resolve } from "node:path";

import * as hookify from "@altalyst/hookify";
import { SUGGESTED_HOOKS } from "@altalyst/hookify-detectors";
import tsParser from "@typescript-eslint/parser";
import { ESLint, type Linter } from "eslint";
import { describe, expect, it } from "vitest";

import { findDeprecation } from "../src/deprecations.ts";
import plugin from "../src/index.ts";

/** The repository root. */
const REPO_ROOT = resolve(import.meta.dirname, "../../..");

/** The docs site's demo components, which are real code written with hookify. */
const EXAMPLES_DIR = resolve(REPO_ROOT, "docs-site/src/hook-examples");

/**
 * Lints code with a flat config, as a project would.
 *
 * @param code - The source.
 * @param config - The config objects, after the TypeScript parser.
 * @returns The rule IDs reported.
 */
const lint = async (code: string, config: Linter.Config[]) => {
  const eslint = new ESLint({
    overrideConfigFile: true,
    overrideConfig: [
      {
        files: ["**/*.tsx"],
        languageOptions: {
          parser: tsParser,
          parserOptions: { ecmaFeatures: { jsx: true } },
        },
      },
      ...config,
    ],
    cwd: resolve(import.meta.dirname, ".."),
  });
  const [result] = await eslint.lintText(code, { filePath: "Panel.tsx" });
  return result.messages.map(({ ruleId }) => ruleId);
};

/** A component with a hand-written event listener and a deprecated import. */
const CODE = `
  import { useDebounce } from "@altalyst/hookify";
  export const Panel = () => {
    useEffect(() => {
      window.addEventListener("resize", onResize);
      return () => window.removeEventListener("resize", onResize);
    }, []);
    return useDebounce;
  };`;

describe("configs.strict", () => {
  const { recommended, strict } = plugin.configs;

  it("is the recommended config plus prefer-hookify as a warning", () => {
    expect(strict.name).toBe("hookify/strict");
    expect(strict.plugins?.hookify).toBe(plugin);
    expect(strict.settings).toEqual(recommended.settings);
    expect(strict.rules).toEqual({
      ...recommended.rules,
      "hookify/prefer-hookify": "warn",
    });
  });

  it("reports the suggestion along with the deprecation", async () => {
    expect(await lint(CODE, [strict])).toEqual([
      "hookify/no-deprecated-hooks",
      "hookify/prefer-hookify",
    ]);
  });

  it("is off in the recommended config", async () => {
    expect(await lint(CODE, [recommended])).toEqual([
      "hookify/no-deprecated-hooks",
    ]);
    expect(recommended.rules).not.toHaveProperty("hookify/prefer-hookify");
  });
});

describe("the hooks the rule suggests", () => {
  it("are all current exports of the library", () => {
    const exported = hookify as Record<string, unknown>;
    for (const name of SUGGESTED_HOOKS) {
      expect(typeof exported[name], name).toBe("function");
      expect(findDeprecation(name), name).toBeUndefined();
    }
  });

  it("each have a docs page", () => {
    for (const name of SUGGESTED_HOOKS) {
      const slug = name.replace(
        /[A-Z]/g,
        (letter) => `-${letter.toLowerCase()}`
      );
      const pages = readdirSync(resolve(REPO_ROOT, "docs-site/docs/hooks"));
      expect(pages, name).toContain(`${slug}.mdx`);
    }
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

  it("has nothing for the rule to suggest", async () => {
    const files = sourceFiles(EXAMPLES_DIR);
    expect(files.length).toBeGreaterThan(50);

    // The base path must contain the files, or ESLint ignores them.
    const eslint = new ESLint({
      cwd: REPO_ROOT,
      overrideConfigFile: true,
      overrideConfig: [
        {
          files: ["**/*.{ts,tsx}"],
          languageOptions: {
            parser: tsParser,
            parserOptions: { ecmaFeatures: { jsx: true } },
          },
          // Demos may disable rules of the repo's own lint config, which aren't
          // loaded here. This also stops a demo from silencing this rule.
          linterOptions: { noInlineConfig: true },
          plugins: { hookify: plugin },
          rules: { "hookify/prefer-hookify": "error" },
        },
      ],
    });
    const results = await eslint.lintFiles(files);

    // Ignoring inline comments adds a warning with no rule for each one, so
    // keep only this rule's reports and files that don't parse.
    const reports = results.flatMap((result) =>
      result.messages
        .filter(
          ({ ruleId, fatal }) => fatal || ruleId === "hookify/prefer-hookify"
        )
        .map(
          ({ ruleId, line }) =>
            `${relative(EXAMPLES_DIR, result.filePath)}:${line} ${ruleId}`
        )
    );
    expect(reports).toEqual([]);
  });
});
