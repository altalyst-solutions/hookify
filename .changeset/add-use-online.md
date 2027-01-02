---
"@altalyst/hookify": minor
"@altalyst/hookify-mcp": patch
---

Add `useOnline`, which tells whether the browser is online, with an `onChange`
callback for retrying once the connection returns. `@altalyst/hookify/testing`
gains `installOnlineStatus` to go offline and online in tests.
