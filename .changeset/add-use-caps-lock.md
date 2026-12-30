---
"@altalyst/hookify": minor
"@altalyst/hookify-mcp": patch
---

Add `useCapsLock`, which tells whether Caps Lock is on, for example to warn
someone typing a password. It ignores the incomplete key events Chrome sends
when it fills a saved login, and turns off as soon as Caps Lock does in
Chromium on Linux, where the browser reports it late.
