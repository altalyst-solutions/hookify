---
"@altalyst/hookify": patch
"@altalyst/hookify-mcp": patch
---

Corrected the documentation of `installMatchMedia` from `@altalyst/hookify/testing`: jsdom has its own `matchMedia` from version 31.1, but a test can't set what a query matches with it. The fake works as before.
