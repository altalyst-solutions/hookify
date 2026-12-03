# @altalyst/eslint-plugin-hookify

## 0.1.0

### Minor Changes

- [#165](https://github.com/altalyst-solutions/hookify/pull/165) [`c0667f0`](https://github.com/altalyst-solutions/hookify/commit/c0667f06a3994c9c2871b0647e2f529a13b5dc51) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - First release of `@altalyst/eslint-plugin-hookify`, ESLint rules for Hookify, for ESLint 9 flat configs from ES module and CommonJS config files. `hookify/no-deprecated-hooks` reports deprecated hooks and types (`useDebounce`, `useThrottle` and `UseThrottleOptions` today) and fixes them with `eslint --fix`, in named, aliased, type-only and namespace imports and in re-exports, keeping the meaning of your code: an alias keeps its local name, and a re-export keeps exporting the old name. `hookify/prefer-hookify` suggests a hook where code does by hand what a hook does (an event listener in an effect, a debounce, an `IntersectionObserver`, a `matchMedia` subscription, the previous-value ref) and never fixes anything. `configs.recommended` turns on the deprecation rule and makes `react-hooks/exhaustive-deps` check the dependency arrays of `useEffectAfterMount` and `useIsomorphicLayoutEffect`; `configs.strict` adds the suggestion rule. The list of deprecated exports is generated from the library when the plugin is built, so it can't drift from it.
