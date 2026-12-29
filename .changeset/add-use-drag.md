---
"@altalyst/hookify": minor
"@altalyst/hookify-mcp": patch
---

Add `useDrag`, which follows a pointer dragged from an element, for resizing
panes or moving boxes. It captures the pointer, follows only the pointer that
started the drag, and calls `onEnd` once, saying whether the pointer moved and
whether the drag was cancelled.
