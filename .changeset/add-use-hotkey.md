---
"@altalyst/hookify": minor
"@altalyst/hookify-mcp": patch
---

Add `useHotkey`, a hook that runs a function when a keyboard shortcut such as `"mod+k"` is pressed. `mod` means Cmd on a Mac and Ctrl elsewhere. It accepts one shortcut or an array, ignores shortcuts typed into form fields and the repeated presses of a held key unless you opt in, and can listen on an element, a ref, `document` or `window`.
