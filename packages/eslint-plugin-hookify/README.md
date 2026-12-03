<div align="center">
  <img src="https://raw.githubusercontent.com/altalyst-solutions/hookify/main/docs-site/static/img/logo.svg" alt="Hookify logo" width="120" height="120" />

  <h1>Hookify ESLint plugin</h1>

  <p><strong>Migrate off deprecated <a href="https://www.npmjs.com/package/@altalyst/hookify">hookify</a> hooks with <code>eslint --fix</code>, and get a nudge when a hook already does the job.</strong></p>

  <p>
    <a href="https://www.npmjs.com/package/@altalyst/eslint-plugin-hookify"><img src="https://img.shields.io/npm/v/@altalyst/eslint-plugin-hookify.svg?color=3ECC5F" alt="npm version" /></a>
    <a href="https://www.npmjs.com/package/@altalyst/eslint-plugin-hookify"><img src="https://img.shields.io/npm/dm/@altalyst/eslint-plugin-hookify.svg?color=3ECC5F" alt="npm downloads" /></a>
    <img src="https://img.shields.io/node/v/@altalyst/eslint-plugin-hookify.svg?color=339933" alt="Node.js version" />
    <img src="https://img.shields.io/badge/ESLint-9-4B32C3.svg" alt="ESLint 9 flat config" />
    <a href="https://github.com/altalyst-solutions/hookify/actions/workflows/pr-check.yml"><img src="https://github.com/altalyst-solutions/hookify/actions/workflows/pr-check.yml/badge.svg" alt="PR Check status" /></a>
    <a href="https://github.com/altalyst-solutions/hookify/blob/main/LICENSE"><img src="https://img.shields.io/npm/l/@altalyst/eslint-plugin-hookify.svg?color=blue" alt="MIT license" /></a>
  </p>

  <p>
    <a href="#set-it-up">Set it up</a> ·
    <a href="#rules">Rules</a> ·
    <a href="https://altalyst-solutions.github.io/hookify/next/eslint-plugin">Documentation</a> ·
    <a href="https://github.com/altalyst-solutions/hookify/blob/main/packages/eslint-plugin-hookify/CHANGELOG.md">Changelog</a> ·
    <a href="https://github.com/altalyst-solutions/hookify/discussions">Discussions</a>
  </p>
</div>

---

When [`@altalyst/hookify`](https://www.npmjs.com/package/@altalyst/hookify)
renames or deprecates a hook, finding every use by hand is tedious.
`@altalyst/eslint-plugin-hookify` is an [ESLint](https://eslint.org) plugin
that finds them for you and rewrites them, and also points out code that does
by hand what a hook already does.

- **Fixes itself:** `hookify/no-deprecated-hooks` migrates deprecated hooks and
  types with `eslint --fix`, keeping the meaning of your code.
- **Never out of date:** the list of deprecated exports is generated from the
  library when the plugin is built, so it can't drift from it.
- **Quiet by default:** `hookify/prefer-hookify` only suggests, never fixes,
  and is off until you turn it on.
- **Catches more than hookify's own hooks:** the recommended config makes
  `react-hooks/exhaustive-deps` check the dependency arrays of
  `useEffectAfterMount` and `useIsomorphicLayoutEffect`.

## What it looks like

With the `strict` config, linting a component that uses a deprecated hook and
hand-writes an event listener reports:

```text
src/SearchBox.tsx
  1:10  warning  'useDebounce' is a deprecated hook and will be removed in version
                 0.16.0. Use 'useDebouncedCallback' instead
                 hookify/no-deprecated-hooks
  4:3   warning  Adds an event listener in an effect and removes it in the cleanup;
                 useEventListener does both and always calls the latest handler.
                 See https://altalyst-solutions.github.io/hookify/hooks/use-event-listener
                 hookify/prefer-hookify

✖ 2 problems (0 errors, 2 warnings)
  0 errors and 1 warning potentially fixable with the `--fix` option.
```

Run `eslint --fix` and the deprecated import and its calls become
`useDebouncedCallback`. The listener is left for you: replacing it with
`useEventListener` changes details such as when it runs, so you decide.

## Set it up

Requires ESLint 9 with a flat config, and Node.js 22 or later. Works from an ES
module config and from a CommonJS one, and has no dependencies.

```bash
npm install --save-dev @altalyst/eslint-plugin-hookify
```

```js
// eslint.config.js
import hookify from "@altalyst/eslint-plugin-hookify";
import reactHooks from "eslint-plugin-react-hooks";

export default [
  reactHooks.configs.flat.recommended,
  hookify.configs.recommended,
];
```

In a CommonJS config, `require` returns the plugin itself, with no `.default`:

```js
// eslint.config.cjs
const hookify = require("@altalyst/eslint-plugin-hookify");
const reactHooks = require("eslint-plugin-react-hooks");

module.exports = [
  reactHooks.configs.flat.recommended,
  hookify.configs.recommended,
];
```

| Config                        | What it turns on                                                                                 |
| ----------------------------- | ------------------------------------------------------------------------------------------------ |
| `hookify.configs.recommended` | `hookify/no-deprecated-hooks` as a warning, and the dependency-array check for the effect hooks. |
| `hookify.configs.strict`      | Everything in `recommended`, plus `hookify/prefer-hookify` as a warning.                         |

To pick rules yourself:

```js
export default [
  {
    plugins: { hookify },
    rules: { "hookify/no-deprecated-hooks": "error" },
  },
];
```

### `eslint-plugin-react-hooks` versions

The recommended config sets the `react-hooks` setting `additionalEffectHooks`,
which `eslint-plugin-react-hooks` 6 and 7 read. It has no effect on version 4 or
5, where you pass the hooks as a rule option instead:

```js
"react-hooks/exhaustive-deps": [
  "warn",
  { additionalHooks: "^(useEffectAfterMount|useIsomorphicLayoutEffect)$" },
],
```

A rule option you set yourself replaces the setting, so include these hooks in
your pattern.

## Rules

### `hookify/no-deprecated-hooks`

Replaces deprecated hooks and types, such as `useDebounce` and `useThrottle`,
with their successors, and keeps doing so after the library removes them (the
message then says "was removed in version 0.16.0"), in named, aliased, type-only and namespace imports and in
re-exports. Fixes keep the meaning of your code: an alias keeps its local name,
a re-export keeps exporting the old name, and a shorthand property keeps its
name. When the replacement name is already used where the import is, the rule
reports without a fix. It doesn't look at `require()`, dynamic `import()` or
computed access.

### `hookify/prefer-hookify`

Reports, never fixes, where code does by hand what a hook does: an event
listener in an effect (`useEventListener`), a debounce (`useDebouncedValue` or
`useDebouncedCallback`), an `IntersectionObserver` (`useIntersectionObserver`),
a `matchMedia` subscription (`useMediaQuery`) and the previous-value ref
(`usePrevious`). It only reports when the whole pattern, cleanup included, is
there. Review each report: the hand-written version may do something on purpose
that the hook doesn't.

## Development

The list of deprecated exports is generated at build time
(`scripts/build-deprecations.ts`) from the library's type declarations and the
hook pages' front matter. From the repository root:

```bash
pnpm build               # the library, then this plugin
pnpm test:eslint-plugin  # tests, including RuleTester cases for every rule
```

See [CONTRIBUTING.md](https://github.com/altalyst-solutions/hookify/blob/main/CONTRIBUTING.md)
for the full workflow.

## License

MIT © [Altalyst Solutions](https://github.com/altalyst-solutions)
