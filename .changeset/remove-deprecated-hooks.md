---
"@altalyst/hookify": minor
"@altalyst/hookify-mcp": patch
---

**Breaking:** remove the deprecated `useDebounce` and `useThrottle` hooks and the deprecated `UseThrottleOptions` type, which were announced for removal in 0.16.0. Replace `useDebounce` with `useDebouncedCallback` (same arguments and behavior), `useThrottle` with `useThrottledValue` (same arguments and behavior) and `UseThrottleOptions` with `UseThrottledValueOptions`. The `hookify/no-deprecated-hooks` rule in `@altalyst/eslint-plugin-hookify` migrates all three with `eslint --fix`.
