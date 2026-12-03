---
"@altalyst/hookify": minor
"@altalyst/hookify-mcp": patch
---

Announces that the deprecated `useDebounce`, `useThrottle` and `UseThrottleOptions` will be removed in version 0.16.0. They keep working exactly as before until then. Use `useDebouncedCallback`, `useThrottledValue` and `UseThrottledValueOptions` instead, which are drop-in replacements with the same arguments. The deprecation notes, the hook pages and the README now give the version, so you have a release to migrate in. If you use `@altalyst/eslint-plugin-hookify`, `hookify/no-deprecated-hooks` rewrites them for you with `eslint --fix`.
