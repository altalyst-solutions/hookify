import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import tsParser from "@typescript-eslint/parser";
import { ESLint, type Linter } from "eslint";
import reactHooks from "eslint-plugin-react-hooks";
import ts from "typescript";
import { describe, expect, it } from "vitest";

import { ADDITIONAL_EFFECT_HOOKS } from "../src/effect-hooks.ts";
import plugin from "../src/index.ts";

/** The sample project that uses the recommended config, as a consumer would. */
const FIXTURE = resolve(import.meta.dirname, "fixtures/recommended");

/** The library's bundled type definitions. */
const DECLARATIONS = resolve(
  import.meta.dirname,
  "../../hookify/dist/index.d.ts"
);

/** The code of a component whose effect uses `id` but doesn't list it. */
const missingDependency = (hook: string) => `
  import { ${hook} } from "@altalyst/hookify";
  export const Panel = ({ id }: { id: string }) => {
    ${hook}(() => {
      console.log(id);
    }, []);
    return null;
  };`;

/**
 * Lints code with a flat config, as a project would.
 *
 * @param code - The source.
 * @param config - The config objects, after the TypeScript parser.
 * @returns The rule IDs and messages that were reported.
 */
const lint = async (code: string, config: Linter.Config[]) => {
  const eslint = new ESLint({
    overrideConfigFile: true,
    overrideConfig: [
      { files: ["**/*.tsx"], languageOptions: { parser: tsParser } },
      ...config,
    ],
    cwd: resolve(import.meta.dirname, ".."),
  });
  const [result] = await eslint.lintText(code, { filePath: "Panel.tsx" });
  return result.messages.map(({ ruleId, message }) => ({ ruleId, message }));
};

describe("configs.recommended", () => {
  const { recommended } = plugin.configs;

  it("registers the plugin and warns about deprecated hooks", () => {
    expect(recommended.name).toBe("hookify/recommended");
    expect(recommended.plugins?.hookify).toBe(plugin);
    expect(recommended.rules).toEqual({
      "hookify/no-deprecated-hooks": "warn",
    });
  });

  it("tells react-hooks which hooks take a dependency array, without registering it", () => {
    expect(recommended.settings).toEqual({
      "react-hooks": { additionalEffectHooks: ADDITIONAL_EFFECT_HOOKS },
    });
    expect(Object.keys(recommended.plugins ?? {})).toEqual(["hookify"]);
    expect(Object.keys(recommended.rules ?? {})).toEqual([
      "hookify/no-deprecated-hooks",
    ]);
  });

  it("is a single config object that can be spread or listed", () => {
    expect(Array.isArray(recommended)).toBe(false);
    expect(typeof recommended).toBe("object");
  });
});

describe("with eslint-plugin-react-hooks", () => {
  const withReactHooks: Linter.Config[] = [
    reactHooks.configs.flat.recommended,
    plugin.configs.recommended,
  ];

  for (const hook of ["useEffectAfterMount", "useIsomorphicLayoutEffect"]) {
    it(`reports a missing dependency in ${hook}`, async () => {
      const messages = await lint(missingDependency(hook), withReactHooks);

      expect(messages).toEqual([
        {
          ruleId: "react-hooks/exhaustive-deps",
          message: expect.stringContaining(
            `React Hook ${hook} has a missing dependency: 'id'`
          ),
        },
      ]);
    });

    it(`stays quiet about ${hook} without the recommended config`, async () => {
      const messages = await lint(missingDependency(hook), [
        reactHooks.configs.flat.recommended,
      ]);
      expect(messages).toEqual([]);
    });
  }

  it("accepts a complete dependency array", async () => {
    const code = `
      import { useEffectAfterMount } from "@altalyst/hookify";
      export const Panel = ({ id }: { id: string }) => {
        useEffectAfterMount(() => {
          console.log(id);
        }, [id]);
        return null;
      };`;
    expect(await lint(code, withReactHooks)).toEqual([]);
  });

  it("doesn't touch hooks with similar names", async () => {
    const code = `
      import { useEffectAfterMountOnce } from "./mine";
      export const Panel = ({ id }: { id: string }) => {
        useEffectAfterMountOnce(() => {
          console.log(id);
        }, []);
        return null;
      };`;
    expect(await lint(code, withReactHooks)).toEqual([]);
  });

  it("still checks React's own hooks", async () => {
    const code = `
      import { useEffect } from "react";
      export const Panel = ({ id }: { id: string }) => {
        useEffect(() => {
          console.log(id);
        }, []);
        return null;
      };`;
    const messages = await lint(code, withReactHooks);
    expect(messages.map(({ ruleId }) => ruleId)).toEqual([
      "react-hooks/exhaustive-deps",
    ]);
  });

  it("keeps a project's own additionalHooks option, which replaces the setting", async () => {
    const messages = await lint(missingDependency("useEffectAfterMount"), [
      reactHooks.configs.flat.recommended,
      plugin.configs.recommended,
      {
        rules: {
          "react-hooks/exhaustive-deps": [
            "warn",
            { additionalHooks: "^useSomethingElse$" },
          ],
        },
      },
    ]);
    expect(messages).toEqual([]);
  });

  it("also reports removed hooks in the same run", async () => {
    const code = `
      import { useDebounce } from "@altalyst/hookify";
      export const run = useDebounce;`;
    const messages = await lint(code, withReactHooks);
    expect(messages).toEqual([
      {
        ruleId: "hookify/no-deprecated-hooks",
        message: expect.stringContaining(
          "'useDebounce' is a hook that was removed"
        ),
      },
    ]);
  });
});

describe("without eslint-plugin-react-hooks", () => {
  it("lints fine and only reports hookify's rule", async () => {
    const code = `
      import { useDebounce } from "@altalyst/hookify";
      export const run = useDebounce;`;
    const messages = await lint(code, [plugin.configs.recommended]);
    expect(messages.map(({ ruleId }) => ruleId)).toEqual([
      "hookify/no-deprecated-hooks",
    ]);
  });
});

describe("a project using the compiled package", () => {
  /** The config files a project can use, which load the ESM and CommonJS builds. */
  const CONFIGS = ["eslint.config.mjs", "eslint.config.cjs"];

  for (const configFile of CONFIGS) {
    it(`loads ${configFile} and reports a missing dependency in useEffectAfterMount`, async () => {
      const eslint = new ESLint({
        cwd: FIXTURE,
        overrideConfigFile: resolve(FIXTURE, configFile),
      });
      const [panel] = await eslint.lintFiles(["src/Panel.tsx"]);

      const reports = panel.messages.map(({ ruleId, message, severity }) => ({
        ruleId,
        severity,
        message,
      }));
      expect(reports).toEqual([
        {
          ruleId: "hookify/no-deprecated-hooks",
          severity: 1,
          message: expect.stringContaining(
            "'useDebounce' is a hook that was removed"
          ),
        },
        {
          ruleId: "react-hooks/exhaustive-deps",
          severity: 1,
          message: expect.stringContaining(
            "React Hook useEffectAfterMount has a missing dependency: 'id'"
          ),
        },
        {
          ruleId: "react-hooks/exhaustive-deps",
          severity: 1,
          message: expect.stringContaining(
            "React Hook useIsomorphicLayoutEffect has a missing dependency: 'onChange'"
          ),
        },
      ]);
    });

    it(`has nothing to report with ${configFile} in a file that follows the rules`, async () => {
      const eslint = new ESLint({
        cwd: FIXTURE,
        overrideConfigFile: resolve(FIXTURE, configFile),
      });
      const [complete] = await eslint.lintFiles(["src/Complete.tsx"]);
      expect(complete.messages).toEqual([]);
    });
  }
});

describe("the list of effect hooks", () => {
  const source = ts.createSourceFile(
    DECLARATIONS,
    readFileSync(DECLARATIONS, "utf8"),
    ts.ScriptTarget.ES2022,
    true
  );

  /** The React effect hooks that a hook can be declared as a copy of. */
  const EFFECT_HOOKS = new Set([
    "useEffect",
    "useLayoutEffect",
    "useInsertionEffect",
  ]);

  /**
   * Finds the hooks the library exports that behave like an effect: they take
   * a parameter named `deps`, or are another effect hook, as
   * `useIsomorphicLayoutEffect: typeof useLayoutEffect` is.
   *
   * @returns Every such hook's name, and the names of all the hooks.
   */
  const readHooks = () => {
    const all: string[] = [];
    const effectLike: string[] = [];
    for (const statement of source.statements) {
      if (!ts.isVariableStatement(statement)) continue;
      for (const { name, type } of statement.declarationList.declarations) {
        if (!ts.isIdentifier(name) || !/^use[A-Z]/.test(name.text)) continue;
        all.push(name.text);

        const takesDeps =
          type !== undefined &&
          ts.isFunctionTypeNode(type) &&
          type.parameters.some(
            (parameter) =>
              ts.isIdentifier(parameter.name) && parameter.name.text === "deps"
          );
        const copiesEffect =
          type !== undefined &&
          ts.isTypeQueryNode(type) &&
          ts.isIdentifier(type.exprName) &&
          EFFECT_HOOKS.has(type.exprName.text);
        if (takesDeps || copiesEffect) effectLike.push(name.text);
      }
    }
    return { all, effectLike };
  };

  const listed = new RegExp(ADDITIONAL_EFFECT_HOOKS);
  const { all, effectLike } = readHooks();

  it("includes every hook of the library that takes a dependency array", () => {
    expect(effectLike.sort()).toEqual([
      "useEffectAfterMount",
      "useIsomorphicLayoutEffect",
    ]);
    for (const name of effectLike) {
      expect(listed.test(name), name).toBe(true);
    }
  });

  it("names only hooks that the library exports", () => {
    const names = /^\^\((.+)\)\$$/
      .exec(ADDITIONAL_EFFECT_HOOKS)?.[1]
      .split("|");
    expect(names).toBeDefined();
    for (const name of names ?? []) {
      expect(all, name).toContain(name);
    }
  });

  it("matches no other hook of the library", () => {
    const matches = all.filter((name) => listed.test(name)).sort();
    expect(matches).toEqual(effectLike.sort());
  });
});
