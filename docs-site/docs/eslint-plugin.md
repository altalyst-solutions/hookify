---
title: ESLint plugin
description: Find and fix deprecated Hookify hooks with ESLint, check the dependency arrays of Hookify's effect hooks, and get suggestions for code a hook could replace.
slug: /eslint-plugin
---

# ESLint plugin

`@altalyst/eslint-plugin-hookify` adds ESLint rules for Hookify:

- **`hookify/no-deprecated-hooks`** reports deprecated hooks and types, and
  fixes them with `eslint --fix`.
- **`hookify/prefer-hookify`** suggests a hook where code does by hand what the
  hook already does. It is off unless you turn it on.
- The **recommended config** also makes
  [`react-hooks/exhaustive-deps`](https://react.dev/reference/eslint-plugin-react-hooks/lints/exhaustive-deps)
  check the dependency arrays of
  [`useEffectAfterMount`](/hooks/use-effect-after-mount) and
  [`useIsomorphicLayoutEffect`](/hooks/use-isomorphic-layout-effect).

## Install

```bash
npm install --save-dev @altalyst/eslint-plugin-hookify
```

It needs ESLint 9 with a flat config (`eslint.config.js`), and Node.js 22 or
later. It works from an ES module config and from a CommonJS one, and has
no dependencies of its own.

The [changelog](/changelog/eslint-plugin) lists what each release changed.

## Set it up

Add the recommended config to your flat config. If you use
[`eslint-plugin-react-hooks`](https://www.npmjs.com/package/eslint-plugin-react-hooks),
add its config first:

```js title="eslint.config.js"
import hookify from "@altalyst/eslint-plugin-hookify";
import reactHooks from "eslint-plugin-react-hooks";

export default [
  reactHooks.configs.flat.recommended,
  hookify.configs.recommended,
];
```

In a CommonJS config, `require` returns the plugin itself, so there is no
`.default`:

```js title="eslint.config.cjs"
const hookify = require("@altalyst/eslint-plugin-hookify");
const reactHooks = require("eslint-plugin-react-hooks");

module.exports = [
  reactHooks.configs.flat.recommended,
  hookify.configs.recommended,
];
```

The rules read syntax, not types, so they work with any parser, including
`typescript-eslint`'s.

### Configs

| Config                        | What it turns on                                                                                                   |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `hookify.configs.recommended` | `hookify/no-deprecated-hooks` as a warning, and the dependency-array check for Hookify's effect hooks (see below). |
| `hookify.configs.strict`      | Everything in `recommended`, plus `hookify/prefer-hookify` as a warning.                                           |

Each config is a single flat config object that registers the plugin as
`hookify`, so you can list it or spread it. To pick rules yourself, register the
plugin and set the rules:

```js title="eslint.config.js"
import hookify from "@altalyst/eslint-plugin-hookify";

export default [
  {
    plugins: { hookify },
    rules: { "hookify/no-deprecated-hooks": "error" },
  },
];
```

### Checking the dependency arrays of effect hooks

`useEffectAfterMount` and `useIsomorphicLayoutEffect` take a dependency array
like `useEffect` does, but `react-hooks/exhaustive-deps` only checks the hooks
it knows. The recommended config tells it about these two through the
`react-hooks` setting `additionalEffectHooks`, so a missing dependency is
reported:

```tsx
useEffectAfterMount(() => {
  console.log(id);
}, []); // React Hook useEffectAfterMount has a missing dependency: 'id'.
```

The setting is read by `eslint-plugin-react-hooks` 6 and 7. With version 4 or 5
it has no effect, so pass the same hooks as a rule option instead:

```js title="eslint.config.js"
export default [
  {
    plugins: { "react-hooks": reactHooks },
    rules: {
      "react-hooks/exhaustive-deps": [
        "warn",
        {
          additionalHooks: "^(useEffectAfterMount|useIsomorphicLayoutEffect)$",
        },
      ],
    },
  },
];
```

If you already set `additionalHooks` yourself, it replaces the setting, so add
these two hooks to your pattern.

## Rules

### `hookify/no-deprecated-hooks`

Reports imports of hooks and types that Hookify has deprecated or removed, such
as `useDebounce` and `useThrottle`, and replaces them with their successors. It
is a fixable rule, so `eslint --fix` migrates your code. It keeps migrating a
name after the library removes it, so it also helps when you upgrade from an
older release.

```ts
// Before
import { useDebounce, type UseThrottleOptions } from "@altalyst/hookify";
const save = useDebounce(persist, 300);

// After eslint --fix
import {
  useDebouncedCallback,
  type UseThrottledValueOptions,
} from "@altalyst/hookify";
const save = useDebouncedCallback(persist, 300);
```

It handles named, aliased, type-only and namespace imports (`hookify.useDebounce`
and `hookify.UseThrottleOptions`), and re-exports. The fix keeps the meaning of
your code:

- An aliased import changes only the imported name, so
  `import { useDebounce as debounce }` keeps working through `debounce`.
- A re-export keeps exporting the old name, so what imports from your module
  doesn't break: `export { useDebounce } from "@altalyst/hookify"` becomes
  `export { useDebouncedCallback as useDebounce } from "@altalyst/hookify"`.
- A shorthand property keeps its name: `{ useDebounce }` becomes
  `{ useDebounce: useDebouncedCallback }`.

When the replacement name is already used where the import is, for example when
a file imports both `useDebounce` and `useDebouncedCallback`, the rule reports
the problem without a fix, because renaming would clash. Merge the imports by
hand.

It doesn't look at `require()` calls, dynamic `import()` or computed access such
as `hookify["useDebounce"]`.

:::note[Where the list comes from]

The list of deprecated exports is generated when the plugin is built, from the
`deprecated` marks on the hook pages and the library's type declarations. Use
the plugin release that matches your Hookify release: a hook that is deprecated
in a newer release of Hookify is reported once you update the plugin.

When Hookify announces when an export will go, the message says so ("will be
removed in version 0.16.0"). The plugin also keeps its own list of exports that
Hookify has removed, so the rule still finds and fixes them in code that you
are upgrading from an older release, with a message that says the export "was
removed in version 0.16.0".

:::

### `hookify/prefer-hookify`

Suggests a hook where code does by hand what the hook does. It only reports,
and never fixes: replacing hand-written code with a hook changes details such as
when it runs, so you should decide. It is off by default, and `configs.strict`
turns it on as a warning.

| It finds                                                                         | Suggested hook                                                |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| An event listener added in an effect and removed in its cleanup                  | [`useEventListener`](/hooks/use-event-listener)               |
| A value copied to state after a `setTimeout`, cleared when the value changes     | [`useDebouncedValue`](/hooks/use-debounced-value)             |
| A debounce written in a component or hook: clear the timer, start a new one      | [`useDebouncedCallback`](/hooks/use-debounced-callback)       |
| An `IntersectionObserver` for one element, created and disconnected in an effect | [`useIntersectionObserver`](/hooks/use-intersection-observer) |
| A `matchMedia` query subscribed to with a `change` listener or `onchange`        | [`useMediaQuery`](/hooks/use-media-query)                     |
| A ref that an effect sets to a value and the render reads                        | [`usePrevious`](/hooks/use-previous)                          |

It only reports when the whole hand-written pattern is there, cleanup included,
and it leaves look-alikes alone: sockets and elements created inside the effect,
observers that watch many elements, countdowns that schedule their own next
tick, refs that hold the latest callback for a timer, and a standalone
`debounce` utility outside any component or hook. It can still be wrong when
the hand-written version does something on purpose that the hook doesn't, so
review each report.

If you use AI coding agents, the
[MCP server's `suggest_hooks` tool](/ai-agents#finding-code-a-hook-could-replace)
finds the same patterns, and a few more, across files you point it at.
