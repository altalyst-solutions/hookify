# @altalyst/hookify-mcp

## 0.2.9

### Patch Changes

- [#255](https://github.com/altalyst-solutions/hookify/pull/255) [`11eb809`](https://github.com/altalyst-solutions/hookify/commit/11eb809fd2be42c72e8a1fa8251e63fa0f600ff3) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - Add `useCapsLock`, which tells whether Caps Lock is on, for example to warn
  someone typing a password. It ignores the incomplete key events Chrome sends
  when it fills a saved login, and turns off as soon as Caps Lock does in
  Chromium on Linux, where the browser reports it late.

- [#253](https://github.com/altalyst-solutions/hookify/pull/253) [`529a7b2`](https://github.com/altalyst-solutions/hookify/commit/529a7b260c8b1dc31261ead7165f23f312bb4676) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - Add `useDrag`, which follows a pointer dragged from an element, for resizing
  panes or moving boxes. It captures the pointer, follows only the pointer that
  started the drag, and calls `onEnd` once, saying whether the pointer moved and
  whether the drag was cancelled.

- [#259](https://github.com/altalyst-solutions/hookify/pull/259) [`cbd5bf4`](https://github.com/altalyst-solutions/hookify/commit/cbd5bf435b153cf32ca4668c64aa7b50d8e3ee44) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - Add `useOnline`, which tells whether the browser is online, with an `onChange`
  callback for retrying once the connection returns. `@altalyst/hookify/testing`
  gains `installOnlineStatus` to go offline and online in tests.

## 0.2.8

### Patch Changes

- [#249](https://github.com/altalyst-solutions/hookify/pull/249) [`313cd1c`](https://github.com/altalyst-solutions/hookify/commit/313cd1c48ef2cb71486b50c7744d5858f79621d0) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - Corrected the documentation of `installMatchMedia` from `@altalyst/hookify/testing`: jsdom has its own `matchMedia` from version 31.1, but a test can't set what a query matches with it. The fake works as before.

## 0.2.7

### Patch Changes

- [#228](https://github.com/altalyst-solutions/hookify/pull/228) [`bdf6d65`](https://github.com/altalyst-solutions/hookify/commit/bdf6d65c9ca76ea8b9882e18a899fb074b9f22e3) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - Add `useFocusWithin`, a hook that tells whether focus is on an element or anywhere inside it, like the CSS `:focus-within` selector but available in JavaScript. Moving focus between descendants does not count as leaving. It returns a `ref` and a `focused` flag, accepts `enabled` and `onFocusChange`, and resets itself if the element is removed while focused.

- [#231](https://github.com/altalyst-solutions/hookify/pull/231) [`ad648c3`](https://github.com/altalyst-solutions/hookify/commit/ad648c384d83070c587d8574fac1dbdf0cb3ddc0) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - Add `useKeyboardOpen`, a hook that tells whether an on-screen keyboard is probably open by comparing the visible area with the window, ignoring pinch-zoom. It returns a boolean, is hydration-safe, and accepts `enabled` and a `threshold` in pixels. The result is a heuristic: it returns `false` where the layout resizes with the keyboard.

- [#232](https://github.com/altalyst-solutions/hookify/pull/232) [`f2e17b2`](https://github.com/altalyst-solutions/hookify/commit/f2e17b2b73b06897efe46ecff9b4cdf305af6a46) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - Add `useOverflows`, a hook that tells whether an element's content is larger than the element, for example to show a "Show more" button only when clamped text is actually cut off. It returns a `ref` and an `overflows` flag, checks the vertical axis by default or the horizontal or both, and measures again when the element is resized or its content changes. It accepts `axis`, `enabled` (the last answer is kept while disabled) and a `target` element or ref.

- [#230](https://github.com/altalyst-solutions/hookify/pull/230) [`6ebe291`](https://github.com/altalyst-solutions/hookify/commit/6ebe291fd77517c9e4367694e073d8750894fb64) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - Add `useVisualViewport`, a hook that returns the width, height, offsets and pinch-zoom scale of the visual viewport, the part of the page the user can see above an on-screen keyboard or when zoomed. It only reads, so it never changes the page or the scroll position, and it accepts `enabled` and a `defaultSize` for the server render. `@altalyst/hookify/testing` also gains `installVisualViewport`, a fake `window.visualViewport` for tests, since jsdom has none.

## 0.2.6

### Patch Changes

- [#226](https://github.com/altalyst-solutions/hookify/pull/226) [`4acf531`](https://github.com/altalyst-solutions/hookify/commit/4acf53125f97a4ec0fc162ae270a40789edd6474) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - There are no code changes in this release. It publishes the same code again so that the stable documentation site is rebuilt from the new tag with the new changelog pages, which show the release notes of Hookify, the MCP server and the ESLint plugin on the site, and with the fix that stops the link next to a heading from overlapping the heading text.

## 0.2.5

### Patch Changes

- [#213](https://github.com/altalyst-solutions/hookify/pull/213) [`062fdf4`](https://github.com/altalyst-solutions/hookify/commit/062fdf46a04dc898b91ed81e78234a76381e848e) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - Add `useElapsed`, a hook that returns `true` once a condition has stayed `true` for a given number of milliseconds, and `false` again as soon as it stops. Use it to show a "this is taking longer than usual" message, or to show a spinner only if a request is not fast.

- [#212](https://github.com/altalyst-solutions/hookify/pull/212) [`e698359`](https://github.com/altalyst-solutions/hookify/commit/e698359af1440347091d7941de3ded3a0aa57df7) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - Add `useHotkey`, a hook that runs a function when a keyboard shortcut such as `"mod+k"` is pressed. `mod` means Cmd on a Mac and Ctrl elsewhere. It accepts one shortcut or an array, ignores shortcuts typed into form fields and the repeated presses of a held key unless you opt in, and can listen on an element, a ref, `document` or `window`.

- [#210](https://github.com/altalyst-solutions/hookify/pull/210) [`6674485`](https://github.com/altalyst-solutions/hookify/commit/667448595bbd26297f942b8173e6974b9b8d68a3) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - Add `useHydrated`, a hook that returns `false` on the server and during hydration and `true` once the page is live in the browser. Use it to leave out markup that needs a script until hydration, or to show a browser-only value without a hydration mismatch.

- [#215](https://github.com/altalyst-solutions/hookify/pull/215) [`4e111be`](https://github.com/altalyst-solutions/hookify/commit/4e111bee2ebcf1f60288c7799343d3d559b9a793) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - **Breaking:** remove the deprecated `useDebounce` and `useThrottle` hooks and the deprecated `UseThrottleOptions` type, which were announced for removal in 0.16.0. Replace `useDebounce` with `useDebouncedCallback` (same arguments and behavior), `useThrottle` with `useThrottledValue` (same arguments and behavior) and `UseThrottleOptions` with `UseThrottledValueOptions`. The `hookify/no-deprecated-hooks` rule in `@altalyst/eslint-plugin-hookify` migrates all three with `eslint --fix`.

## 0.2.4

### Patch Changes

- [#207](https://github.com/altalyst-solutions/hookify/pull/207) [`bda2bfb`](https://github.com/altalyst-solutions/hookify/commit/bda2bfb661a8dd50bc33500b943c39668511e513) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - There are no code changes in this release. It publishes the same code again so that the stable documentation site is rebuilt from the new tag with the restructured documentation site, in which the source link on each hook page now points at the source of the released version instead of the `main` branch.

## 0.2.3

### Patch Changes

- [#199](https://github.com/altalyst-solutions/hookify/pull/199) [`bd693bd`](https://github.com/altalyst-solutions/hookify/commit/bd693bd017e1d7173b626a015b16add4c96cbca3) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - The README shown on the npm pages now uses the indigo badge colour of the redesigned documentation site. There are no code changes.

## 0.2.2

### Patch Changes

- [#171](https://github.com/altalyst-solutions/hookify/pull/171) [`faeee35`](https://github.com/altalyst-solutions/hookify/commit/faeee359ca0825fc72d7bb51c003f16d7fa6ee04) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - `suggest_hooks` is more accurate on real code. It now sees calls that use optional chaining, such as `ref.current?.removeEventListener(...)` in a cleanup, which it used to miss, or to report with lower confidence because the removal looked absent. A `matchMedia` query kept in a ref (`media.current = window.matchMedia(...)`) is now suggested as `useMediaQuery` instead of as a plain event listener. And an effect that waits with a conditional delay, such as `status === "submitted" ? delay : 0`, is no longer suggested as `useDebouncedValue`, since that hook always waits.

  A flag that resets itself after a delay (`clearTimeout` then `setTimeout(() => setCopied(false), 2000)`) is now suggested as `useTimeout` instead of `useDebouncedCallback`. When a hook would replace only part of an effect, for example because the effect also calls the handler once up front, the reason now says the effect also does other work.

## 0.2.1

### Patch Changes

- [#168](https://github.com/altalyst-solutions/hookify/pull/168) [`d84f3ac`](https://github.com/altalyst-solutions/hookify/commit/d84f3ac3033f503ead83c6bd9b06ab2d469408e8) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - Announces that the deprecated `useDebounce`, `useThrottle` and `UseThrottleOptions` will be removed in version 0.16.0. They keep working exactly as before until then. Use `useDebouncedCallback`, `useThrottledValue` and `UseThrottledValueOptions` instead, which are drop-in replacements with the same arguments. The deprecation notes, the hook pages and the README now give the version, so you have a release to migrate in. If you use `@altalyst/eslint-plugin-hookify`, `hookify/no-deprecated-hooks` rewrites them for you with `eslint --fix`.

## 0.2.0

### Minor Changes

- [#159](https://github.com/altalyst-solutions/hookify/pull/159) [`56585b1`](https://github.com/altalyst-solutions/hookify/commit/56585b178d321abf291cfa263d35c6202f5afded) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - Adds the `suggest_hooks` tool. Give it a piece of code, or files and directories in your project, and it finds hand-written logic that a hookify hook could replace: a debounce built from `setTimeout`, an effect that adds and removes an event listener, `setInterval` in an effect, an `IntersectionObserver` or `ResizeObserver`, a `matchMedia` listener, `localStorage` mirrored into state, a ref holding the previous value, and an "is mounted" ref. For each match it returns the file and line, the pattern, the hook to use with the reason, and that hook's first example, grouped by hook. Matches are heuristics for you to review, and `minConfidence: "high"` limits them to patterns found with their cleanup. The tool only reads files: it rejects paths outside the project directory, including through symlinks, skips `node_modules`, build output, hidden folders and symlinks, and scans at most 200 files.

## 0.1.3

### Patch Changes

- [#154](https://github.com/altalyst-solutions/hookify/pull/154) [`76fb84b`](https://github.com/altalyst-solutions/hookify/commit/76fb84bbf92981e517c20d216b6c41c1f4eabed5) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - `@altalyst/hookify/testing` now also fakes the Web Locks API and `BroadcastChannel`, so components that use `useWebLock` or `useTabLeader` can be tested. `installWebLocks()` replaces `navigator.locks` with an in-memory lock manager that follows the real queueing rules: requests are granted in order per name, shared locks run together, `ifAvailable`, `steal` and an abort `signal` work, and invalid option combinations reject. Its controller lists the `held` and `pending` locks and every `request`, `hold(name, mode)` takes a lock as another tab would and returns a `release()`, `releaseAll()` frees locks, and `failNext()` makes the next request reject. `installBroadcastChannel()` replaces `BroadcastChannel` with a fake that delivers structured clones to other open channels with the same name, never back to the sender. `peer(name)` returns a stand-in for another tab that can `post()` messages and records what it `received`. Both return a controller with `restore()`.

- [#152](https://github.com/altalyst-solutions/hookify/pull/152) [`c1c03f9`](https://github.com/altalyst-solutions/hookify/commit/c1c03f946395743b45fb791064a654e7ff929650) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - `@altalyst/hookify/testing` now also fakes `matchMedia` and the document's visibility. `installMatchMedia({ matches })` replaces `window.matchMedia`: `setMatches(query, matches)` changes a query and fires `change` on its lists, which support both `addEventListener` and the deprecated `addListener`. `installDocumentVisibility({ visibilityState })` controls `document.visibilityState` and `document.hidden`, and `setVisibility(state)` fires `visibilitychange`. Both expose `listenerCount`, `listenersAdded` and `listenersRemoved`, so a test can check that a component subscribes and cleans up, and both return a controller with `restore()`.

- [#153](https://github.com/altalyst-solutions/hookify/pull/153) [`b9ddd13`](https://github.com/altalyst-solutions/hookify/commit/b9ddd1337dfed8970b122d26be013c5cf1be4ccb) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - `@altalyst/hookify/testing` now also fakes web storage and the clipboard. `createMemoryStorage()` is an in-memory `Storage` that can enforce a `quota` and throw a real `QuotaExceededError`; `installLocalStorage()` and `installSessionStorage()` put one on the window, and can make the global throw a `SecurityError` as when storage is blocked. `dispatchStorageEvent(key, newValue, storage)` simulates another tab changing storage, so cross-tab sync can be tested without writing events by hand. `installClipboard()` replaces `navigator.clipboard`, records what was written, can deny permission with a `NotAllowedError`, and can fail or hold calls in flight with `failNext()` and `deferNext()`.

- [#149](https://github.com/altalyst-solutions/hookify/pull/149) [`5245307`](https://github.com/altalyst-solutions/hookify/commit/52453075020a2f5631649334968b133b12196f23) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - Adds `@altalyst/hookify/testing`, a separate entry with test helpers that don't depend on any test runner. It starts with fakes for `IntersectionObserver` and `ResizeObserver`, which jsdom doesn't implement: `installIntersectionObserver()` and `installResizeObserver()` put a fake on the global and return a controller to `trigger()` entries, inspect the observers that were created, and `restore()` the global. `createIntersectionObserverEntry()` and `createResizeObserverEntry()` build entries for tests. The main `@altalyst/hookify` bundle is unchanged.

- [#155](https://github.com/altalyst-solutions/hookify/pull/155) [`70b41ea`](https://github.com/altalyst-solutions/hookify/commit/70b41eaa2f1fce62773ce35e00f50e321f085cf0) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - `get_hook` now lists the fakes from `@altalyst/hookify/testing` that a hook needs in a test, such as `installIntersectionObserver` for `useIntersectionObserver` or `installWebLocks` and `installBroadcastChannel` for `useTabLeader`, so an agent writing tests for a component that uses the hook reaches for the fake instead of writing a mock by hand.

## 0.1.2

### Patch Changes

- [#136](https://github.com/altalyst-solutions/hookify/pull/136) [`b9d68ba`](https://github.com/altalyst-solutions/hookify/commit/b9d68ba85f49af5ece8e6de60fa15a4e482dc1da) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - The ES and CommonJS bundles now start with the `"use client"` directive, so React Server Component frameworks such as the Next.js App Router treat `@altalyst/hookify` as client code. Calling a hook from a Server Component now fails with a clear "is on the client" error instead of an obscure `useState is not a function` TypeError. Hooks still only run in Client Components, so put the components that call them in a file marked `"use client"`.

## 0.1.1

### Patch Changes

- [#130](https://github.com/altalyst-solutions/hookify/pull/130) [`6db327a`](https://github.com/altalyst-solutions/hookify/commit/6db327aa005d507af24580693051f9be16b41552) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - `get_hook` can now return every documented example when called with `includeAllExamples: true`.

## 0.1.0

### Minor Changes

- [#127](https://github.com/altalyst-solutions/hookify/pull/127) [`7bc9241`](https://github.com/altalyst-solutions/hookify/commit/7bc9241ba609d0a003d610d2bb27fea9041a83b1) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - First release of `@altalyst/hookify-mcp`, an MCP server that gives AI coding agents accurate, version-matched docs for `@altalyst/hookify`, so they use the real API instead of guessing it. Add it to your agent with `npx -y @altalyst/hookify-mcp` (for example `claude mcp add hookify -- npx -y @altalyst/hookify-mcp`). It offers three read-only tools: `list_hooks` lists every hook in a line each, grouped by category; `get_hook` returns a hook's signature, parameters, option and return types with defaults, use cases, behavior details and an example; and `find_hook` recommends hooks for a problem described in plain language, such as "debounce a search input", with the use case each one fits. It runs locally over stdio, makes no network requests, needs Node.js 22 or later, and starts every response with a note when your project has a different `@altalyst/hookify` version installed than the one its docs describe.
