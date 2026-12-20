---
"@altalyst/hookify": minor
"@altalyst/hookify-mcp": patch
---

Add `useOverflows`, a hook that tells whether an element's content is larger than the element, for example to show a "Show more" button only when clamped text is actually cut off. It returns a `ref` and an `overflows` flag, checks the vertical axis by default or the horizontal or both, and measures again when the element is resized or its content changes. It accepts `axis`, `enabled` (the last answer is kept while disabled) and a `target` element or ref.
