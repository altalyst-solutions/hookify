# @altalyst/eslint-plugin-hookify

## 0.1.1

### Patch Changes

- [#168](https://github.com/altalyst-solutions/hookify/pull/168) [`92b29d2`](https://github.com/altalyst-solutions/hookify/commit/92b29d207fba82b3721798e79ff6bcecb735d9ec) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - `hookify/no-deprecated-hooks` now says when a deprecated export will be removed ("will be removed in version 0.16.0"), and keeps its own list of exports that Hookify has removed, so it still finds and fixes `useDebounce`, `useThrottle` and `UseThrottleOptions` in code you are upgrading from an older release, with a message that says it "was removed in version 0.16.0". The plugin's build now fails if the library still exports a name at or after the version that was meant to remove it, so the two can't drift.

## 0.1.0

### Minor Changes

- [#165](https://github.com/altalyst-solutions/hookify/pull/165) [`c0667f0`](https://github.com/altalyst-solutions/hookify/commit/c0667f06a3994c9c2871b0647e2f529a13b5dc51) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - First release of `@altalyst/eslint-plugin-hookify`, ESLint rules for Hookify, for ESLint 9 flat configs from ES module and CommonJS config files. `hookify/no-deprecated-hooks` reports deprecated hooks and types (`useDebounce`, `useThrottle` and `UseThrottleOptions` today) and fixes them with `eslint --fix`, in named, aliased, type-only and namespace imports and in re-exports, keeping the meaning of your code: an alias keeps its local name, and a re-export keeps exporting the old name. `hookify/prefer-hookify` suggests a hook where code does by hand what a hook does (an event listener in an effect, a debounce, an `IntersectionObserver`, a `matchMedia` subscription, the previous-value ref) and never fixes anything. `configs.recommended` turns on the deprecation rule and makes `react-hooks/exhaustive-deps` check the dependency arrays of `useEffectAfterMount` and `useIsomorphicLayoutEffect`; `configs.strict` adds the suggestion rule. The list of deprecated exports is generated from the library when the plugin is built, so it can't drift from it.
