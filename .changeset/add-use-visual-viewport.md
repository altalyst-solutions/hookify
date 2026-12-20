---
"@altalyst/hookify": minor
"@altalyst/hookify-mcp": patch
---

Add `useVisualViewport`, a hook that returns the width, height, offsets and pinch-zoom scale of the visual viewport, the part of the page the user can see above an on-screen keyboard or when zoomed. It only reads, so it never changes the page or the scroll position, and it accepts `enabled` and a `defaultSize` for the server render. `@altalyst/hookify/testing` also gains `installVisualViewport`, a fake `window.visualViewport` for tests, since jsdom has none.
