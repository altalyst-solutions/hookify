---
"@altalyst/eslint-plugin-hookify": patch
---

`hookify/no-deprecated-hooks` now reports `useDebounce`, `useThrottle` and `UseThrottleOptions` as removed in version 0.16.0, instead of as scheduled for removal, because `@altalyst/hookify` 0.16.0 no longer exports them. It still fixes them with `eslint --fix`, so code written against an older release migrates the same way.
