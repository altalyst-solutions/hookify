---
"@altalyst/hookify": minor
"@altalyst/hookify-mcp": patch
---

Add `useKeyboardOpen`, a hook that tells whether an on-screen keyboard is probably open by comparing the visible area with the window, ignoring pinch-zoom. It returns a boolean, is hydration-safe, and accepts `enabled` and a `threshold` in pixels. The result is a heuristic: it returns `false` where the layout resizes with the keyboard.
