---
"@altalyst/hookify": minor
"@altalyst/hookify-mcp": patch
---

Add `useFocusWithin`, a hook that tells whether focus is on an element or anywhere inside it, like the CSS `:focus-within` selector but available in JavaScript. Moving focus between descendants does not count as leaving. It returns a `ref` and a `focused` flag, accepts `enabled` and `onFocusChange`, and resets itself if the element is removed while focused.
