---
"@altalyst/hookify-mcp": minor
---

Adds the `suggest_hooks` tool. Give it a piece of code, or files and directories in your project, and it finds hand-written logic that a hookify hook could replace: a debounce built from `setTimeout`, an effect that adds and removes an event listener, `setInterval` in an effect, an `IntersectionObserver` or `ResizeObserver`, a `matchMedia` listener, `localStorage` mirrored into state, a ref holding the previous value, and an "is mounted" ref. For each match it returns the file and line, the pattern, the hook to use with the reason, and that hook's first example, grouped by hook. Matches are heuristics for you to review, and `minConfidence: "high"` limits them to patterns found with their cleanup. The tool only reads files: it rejects paths outside the project directory, including through symlinks, skips `node_modules`, build output, hidden folders and symlinks, and scans at most 200 files.
