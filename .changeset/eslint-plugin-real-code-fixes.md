---
"@altalyst/eslint-plugin-hookify": patch
---

`hookify/prefer-hookify` is more accurate on real code. A `matchMedia` query kept in a ref (`media.current = window.matchMedia(...)`) is now suggested as `useMediaQuery` instead of as a plain event listener, and an effect that waits with a conditional delay, such as `status === "submitted" ? delay : 0`, is no longer suggested as `useDebouncedValue`, since that hook always waits.

A flag that resets itself after a delay (`clearTimeout` then `setTimeout(() => setCopied(false), 2000)`) is now suggested as `useTimeout` instead of `useDebouncedCallback`. When a hook would replace only part of an effect, for example because the effect also calls the handler once up front, the message now says the effect also does other work.
