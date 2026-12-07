---
"@altalyst/eslint-plugin-hookify": patch
---

`hookify/prefer-hookify` messages for an event listener now name the event, for example `Adds a "resize" event listener in an effect and removes it in the cleanup`. The rule now shares its detectors with the `@altalyst/hookify-mcp` server, so the two stay in step. What the rule reports is unchanged.
