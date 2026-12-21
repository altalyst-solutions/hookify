import js from "@eslint/js";
import prettierRecommended from "eslint-plugin-prettier/recommended";
import react from "eslint-plugin-react";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import simpleImportSort from "eslint-plugin-simple-import-sort";
import jsxA11y from "eslint-plugin-jsx-a11y";
import jsdoc from "eslint-plugin-jsdoc";
import tsdoc from "eslint-plugin-tsdoc";
import globals from "globals";
import tseslint from "typescript-eslint";

export default tseslint.config(
  {
    ignores: [
      "**/dist",
      "**/coverage",
      "docs-site/build",
      "docs-site/.docusaurus",
      "docs-site/docs/api",
      "e2e",
      // Sample projects with deliberate mistakes, linted by the plugin's tests.
      "packages/*/tests/fixtures",
    ],
  },
  {
    extends: [
      js.configs.recommended,
      ...tseslint.configs.recommended,
      react.configs.flat.recommended,
      jsxA11y.flatConfigs.recommended,
      prettierRecommended,
    ],
    files: ["**/*.{ts,tsx}"],
    settings: {
      react: { version: "detect" },
    },
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    plugins: {
      "react-hooks": reactHooks,
      "react-refresh": reactRefresh,
      "simple-import-sort": simpleImportSort,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      "react-refresh/only-export-components": [
        "warn",
        { allowConstantExport: true },
      ],
      "simple-import-sort/imports": "error",
      "simple-import-sort/exports": "error",
    },
  },
  {
    // The docs site and its demos use the automatic JSX runtime, so React
    // does not need to be in scope.
    ...react.configs.flat["jsx-runtime"],
    files: ["docs-site/**/*.{ts,tsx}"],
  },
  {
    // The demos are teaching code that is shown to readers and run in a
    // sandbox. Some read refs or the clock during render on purpose to show
    // what a hook does, and they favour readable text over escaped entities,
    // so these rules would force worse examples.
    files: ["docs-site/src/hook-examples/**/*.tsx"],
    rules: {
      "react-hooks/purity": "off",
      "react-hooks/refs": "off",
      "react/no-unescaped-entities": "off",
      "react/display-name": "off",
      "jsx-a11y/media-has-caption": "off",
    },
  },
  {
    // Hooks must use `useIsomorphicLayoutEffect`: `useLayoutEffect` warns when
    // a component is rendered on the server. The test setup hides that
    // warning for the specs that render on the server inside jsdom, so this
    // rule is what keeps a direct `useLayoutEffect` call from slipping in.
    files: ["packages/hookify/src/**/*.ts"],
    ignores: ["packages/hookify/src/hooks/use-isomorphic-layout-effect.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "react",
              importNames: ["useLayoutEffect"],
              message:
                "Use useIsomorphicLayoutEffect, which falls back to useEffect where there is no DOM.",
            },
          ],
        },
      ],
    },
  },
  {
    ...jsdoc.configs["flat/recommended-typescript-error"],
    plugins: {
      ...jsdoc.configs["flat/recommended-typescript-error"].plugins,
      tsdoc,
    },
    files: [
      "packages/*/src/**/*.ts",
      // The docs site's build code and plain logic. Its components are not
      // included: they are documented with the props of an interface, which the
      // parameter name rule does not accept.
      "docs-site/plugins/**/*.ts",
      "docs-site/src/lib/**/*.ts",
      "docs-site/src/data/**/*.ts",
    ],
    settings: {
      jsdoc: { tagNamePreference: { template: "typeParam" } },
    },
    rules: {
      ...jsdoc.configs["flat/recommended-typescript-error"].rules,
      "jsdoc/tag-lines": "off",
      "tsdoc/syntax": "error",
      "jsdoc/require-jsdoc": "off",
      "jsdoc/require-returns": "off",
      "jsdoc/require-param": "off",
      "jsdoc/check-param-names": "error",
      "jsdoc/no-types": "error",
      "jsdoc/check-tag-names": "error",
    },
  }
);
