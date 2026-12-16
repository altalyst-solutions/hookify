---
"@altalyst/hookify": minor
"@altalyst/hookify-mcp": patch
---

Add `useHydrated`, a hook that returns `false` on the server and during hydration and `true` once the page is live in the browser. Use it to leave out markup that needs a script until hydration, or to show a browser-only value without a hydration mismatch.
