---
"@altalyst/hookify": minor
"@altalyst/hookify-mcp": patch
---

Add `useElapsed`, a hook that returns `true` once a condition has stayed `true` for a given number of milliseconds, and `false` again as soon as it stops. Use it to show a "this is taking longer than usual" message, or to show a spinner only if a request is not fast.
