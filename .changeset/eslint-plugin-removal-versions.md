---
"@altalyst/eslint-plugin-hookify": patch
---

`hookify/no-deprecated-hooks` now says when a deprecated export will be removed ("will be removed in version 0.16.0"), and keeps its own list of exports that Hookify has removed, so it still finds and fixes `useDebounce`, `useThrottle` and `UseThrottleOptions` in code you are upgrading from an older release, with a message that says it "was removed in version 0.16.0". The plugin's build now fails if the library still exports a name at or after the version that was meant to remove it, so the two can't drift.
