import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

import * as hookify from "@altalyst/hookify";
import tsParser from "@typescript-eslint/parser";
import { ESLint, type Linter } from "eslint";
import { describe, expect, it } from "vitest";

import { deprecations, findDeprecation } from "../src/deprecations.ts";
import plugin from "../src/index.ts";

/** The compiled ES module that gets published, which `pnpm build` creates. */
const DIST_ENTRY = pathToFileURL(
  resolve(import.meta.dirname, "../dist/index.js")
).href;

/** The compiled CommonJS module that gets published. */
const DIST_CJS_ENTRY = resolve(import.meta.dirname, "../dist/index.cjs");

/** Loads a CommonJS module, as a project's `eslint.config.cjs` would. */
const require = createRequire(import.meta.url);

/**
 * Lints code with the plugin in a flat config, the way a project would.
 *
 * @param code - The source.
 * @param usedPlugin - The plugin to load. Default is the source's.
 * @returns The messages and the code after the fixes.
 */
const lint = async (code: string, usedPlugin: ESLint.Plugin = plugin) => {
  const config: Linter.Config[] = [
    {
      files: ["**/*.ts"],
      languageOptions: { parser: tsParser },
      plugins: { hookify: usedPlugin },
      rules: { "hookify/no-deprecated-hooks": "error" },
    },
  ];
  const eslint = new ESLint({
    overrideConfigFile: true,
    overrideConfig: config,
    fix: true,
    cwd: resolve(import.meta.dirname, ".."),
  });
  const [result] = await eslint.lintText(code, { filePath: "example.ts" });
  return { messages: result.messages, output: result.output ?? code };
};

describe("the plugin", () => {
  it("names itself and offers its rule", () => {
    expect(plugin.meta).toMatchObject({
      name: "@altalyst/eslint-plugin-hookify",
    });
    expect(plugin.meta.version).toMatch(/^\d+\.\d+\.\d+/);
    expect(Object.keys(plugin.rules)).toEqual([
      "no-deprecated-hooks",
      "prefer-hookify",
    ]);
  });

  it("fixes every deprecated import in a file, over several passes", async () => {
    const { messages, output } = await lint(`
      import { type UseThrottleOptions, useThrottle, useDebounce } from "@altalyst/hookify";
      export const t = (options: UseThrottleOptions) => useThrottle(1, 1, options);
      export const d = useDebounce(() => {}, 1);
    `);

    expect(messages).toEqual([]);
    expect(output).toContain(
      'import { type UseThrottledValueOptions, useThrottledValue, useDebouncedCallback } from "@altalyst/hookify";'
    );
    expect(output).toContain(
      "(options: UseThrottledValueOptions) => useThrottledValue(1, 1, options)"
    );
    expect(output).toContain("useDebouncedCallback(() => {}, 1)");
    expect(output).not.toMatch(
      /useDebounce\b|useThrottle\b|UseThrottleOptions/
    );
  });

  it("reports the code that it can't fix safely", async () => {
    const { messages } = await lint(`
      import { useDebounce, useDebouncedCallback } from "@altalyst/hookify";
      useDebounce(() => {}, 1);
      useDebouncedCallback(() => {}, 1);
    `);

    expect(messages).toHaveLength(1);
    expect(messages[0]).toMatchObject({
      ruleId: "hookify/no-deprecated-hooks",
      severity: 2,
      message:
        "'useDebounce' is a hook that was removed in version 0.16.0. Use 'useDebouncedCallback' instead.",
    });
  });

  it("works from the compiled ESM package", async () => {
    const dist = (await import(DIST_ENTRY)) as { default: ESLint.Plugin };
    const { messages, output } = await lint(
      `import { useThrottle } from "@altalyst/hookify";\nuseThrottle(1, 1);`,
      dist.default
    );

    expect(messages).toEqual([]);
    expect(output).toBe(
      `import { useThrottledValue } from "@altalyst/hookify";\nuseThrottledValue(1, 1);`
    );
  });

  it("works from the compiled CommonJS package, which is the plugin itself", async () => {
    const cjs = require(DIST_CJS_ENTRY) as ESLint.Plugin;
    const { messages, output } = await lint(
      `import { useDebounce } from "@altalyst/hookify";\nuseDebounce(() => {}, 1);`,
      cjs
    );

    expect(Object.keys(cjs).sort()).toEqual(["configs", "meta", "rules"]);
    expect(messages).toEqual([]);
    expect(output).toBe(
      `import { useDebouncedCallback } from "@altalyst/hookify";\nuseDebouncedCallback(() => {}, 1);`
    );
  });

  it("is the same plugin in both builds", async () => {
    const esm = ((await import(DIST_ENTRY)) as { default: ESLint.Plugin })
      .default;
    const cjs = require(DIST_CJS_ENTRY) as ESLint.Plugin;

    expect(esm.meta).toEqual(cjs.meta);
    expect(Object.keys(esm.rules ?? {})).toEqual(Object.keys(cjs.rules ?? {}));
    for (const name of ["recommended", "strict"]) {
      const { plugins: esmPlugins, ...esmConfig } = esm.configs?.[
        name
      ] as Linter.Config;
      const { plugins: cjsPlugins, ...cjsConfig } = cjs.configs?.[
        name
      ] as Linter.Config;
      expect(cjsConfig, name).toEqual(esmConfig);
      expect(Object.keys(cjsPlugins ?? {}), name).toEqual(
        Object.keys(esmPlugins ?? {})
      );
    }
  });

  it("reports the package's own name and version, which are generated at build time", () => {
    const { name, version } = JSON.parse(
      readFileSync(resolve(import.meta.dirname, "../package.json"), "utf8")
    ) as { name: string; version: string };
    expect(plugin.meta).toEqual({ name, version });
    expect((require(DIST_CJS_ENTRY) as ESLint.Plugin).meta).toEqual({
      name,
      version,
    });
  });
});

describe("the deprecation map", () => {
  it("lists the removed hooks and types, with the version that removed them and what replaces them", () => {
    expect(deprecations).toEqual({
      useDebounce: {
        kind: "hook",
        replacement: "useDebouncedCallback",
        removedIn: "0.16.0",
        removed: true,
      },
      useThrottle: {
        kind: "hook",
        replacement: "useThrottledValue",
        removedIn: "0.16.0",
        removed: true,
      },
      UseThrottleOptions: {
        kind: "type",
        replacement: "UseThrottledValueOptions",
        removedIn: "0.16.0",
        removed: true,
      },
    });
  });

  it("maps hooks the library still exports to current hooks, until they are removed", () => {
    const exported = hookify as Record<string, unknown>;
    for (const [name, { kind, replacement, removed }] of Object.entries(
      deprecations
    )) {
      if (kind !== "hook") continue;
      expect(typeof exported[name] === "function", name).toBe(!removed);
      expect(typeof exported[replacement], replacement).toBe("function");
      expect(deprecations[replacement], replacement).toBeUndefined();
    }
  });

  it("never replaces an export with another deprecated one", () => {
    for (const { replacement } of Object.values(deprecations)) {
      expect(findDeprecation(replacement)).toBeUndefined();
    }
  });

  it("doesn't mistake names from Object.prototype for deprecations", () => {
    for (const name of [
      "constructor",
      "toString",
      "__proto__",
      "hasOwnProperty",
    ]) {
      expect(findDeprecation(name), name).toBeUndefined();
    }
  });
});
