# @altalyst/eslint-plugin-hookify

## 0.1.4

### Patch Changes

- [#215](https://github.com/altalyst-solutions/hookify/pull/215) [`4e111be`](https://github.com/altalyst-solutions/hookify/commit/4e111bee2ebcf1f60288c7799343d3d559b9a793) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - `hookify/no-deprecated-hooks` now reports `useDebounce`, `useThrottle` and `UseThrottleOptions` as removed in version 0.16.0, instead of as scheduled for removal, because `@altalyst/hookify` 0.16.0 no longer exports them. It still fixes them with `eslint --fix`, so code written against an older release migrates the same way.

## 0.1.3

### Patch Changes

- [#199](https://github.com/altalyst-solutions/hookify/pull/199) [`bd693bd`](https://github.com/altalyst-solutions/hookify/commit/bd693bd017e1d7173b626a015b16add4c96cbca3) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - The README shown on the npm page now uses the indigo badge colour of the redesigned documentation site. There are no code changes.

## 0.1.2

### Patch Changes

- [#171](https://github.com/altalyst-solutions/hookify/pull/171) [`dcd1687`](https://github.com/altalyst-solutions/hookify/commit/dcd168780ea81ad4890d4a743ea27360f237d0bf) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - `hookify/prefer-hookify` is more accurate on real code. A `matchMedia` query kept in a ref (`media.current = window.matchMedia(...)`) is now suggested as `useMediaQuery` instead of as a plain event listener, and an effect that waits with a conditional delay, such as `status === "submitted" ? delay : 0`, is no longer suggested as `useDebouncedValue`, since that hook always waits.

  A flag that resets itself after a delay (`clearTimeout` then `setTimeout(() => setCopied(false), 2000)`) is now suggested as `useTimeout` instead of `useDebouncedCallback`. When a hook would replace only part of an effect, for example because the effect also calls the handler once up front, the message now says the effect also does other work.

- [#177](https://github.com/altalyst-solutions/hookify/pull/177) [`1c859ad`](https://github.com/altalyst-solutions/hookify/commit/1c859adc4181527adc77f90f53d60d693c42ad1e) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - `hookify/prefer-hookify` messages for an event listener now name the event, for example `Adds a "resize" event listener in an effect and removes it in the cleanup`. The rule now shares its detectors with the `@altalyst/hookify-mcp` server, so the two stay in step. What the rule reports is unchanged.

## 0.1.1

### Patch Changes

- [#168](https://github.com/altalyst-solutions/hookify/pull/168) [`92b29d2`](https://github.com/altalyst-solutions/hookify/commit/92b29d207fba82b3721798e79ff6bcecb735d9ec) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - `hookify/no-deprecated-hooks` now says when a deprecated export will be removed ("will be removed in version 0.16.0"), and keeps its own list of exports that Hookify has removed, so it still finds and fixes `useDebounce`, `useThrottle` and `UseThrottleOptions` in code you are upgrading from an older release, with a message that says it "was removed in version 0.16.0". The plugin's build now fails if the library still exports a name at or after the version that was meant to remove it, so the two can't drift.

## 0.1.0

### Minor Changes

- [#165](https://github.com/altalyst-solutions/hookify/pull/165) [`c0667f0`](https://github.com/altalyst-solutions/hookify/commit/c0667f06a3994c9c2871b0647e2f529a13b5dc51) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - First release of `@altalyst/eslint-plugin-hookify`, ESLint rules for Hookify, for ESLint 9 flat configs from ES module and CommonJS config files. `hookify/no-deprecated-hooks` reports deprecated hooks and types (`useDebounce`, `useThrottle` and `UseThrottleOptions` today) and fixes them with `eslint --fix`, in named, aliased, type-only and namespace imports and in re-exports, keeping the meaning of your code: an alias keeps its local name, and a re-export keeps exporting the old name. `hookify/prefer-hookify` suggests a hook where code does by hand what a hook does (an event listener in an effect, a debounce, an `IntersectionObserver`, a `matchMedia` subscription, the previous-value ref) and never fixes anything. `configs.recommended` turns on the deprecation rule and makes `react-hooks/exhaustive-deps` check the dependency arrays of `useEffectAfterMount` and `useIsomorphicLayoutEffect`; `configs.strict` adds the suggestion rule. The list of deprecated exports is generated from the library when the plugin is built, so it can't drift from it.
