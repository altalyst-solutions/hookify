# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/).

Releases are managed with [Changesets](https://github.com/changesets/changesets)
(see [CONTRIBUTING.md](./CONTRIBUTING.md#commit-messages-and-versioning)).
Each PR that changes the published package includes a changeset describing
the bump and the change; merging the resulting "Version Packages" pull
request bumps the version, appends a new section below (grouped by `Major
Changes` / `Minor Changes` / `Patch Changes`, each linking back to its PR),
and publishes to npm. Entries below this point are written by Changesets
rather than by hand. For the full list of published versions, see the
[npm version history](https://www.npmjs.com/package/@altalyst/hookify?activeTab=versions)
or the [GitHub tags](https://github.com/altalyst-solutions/hookify/tags)
(tags from `0.5.1` and earlier have no `v` prefix, e.g. `0.4.0`; tags from
`0.6.0` onward are named `v<version>`, e.g. `v0.6.0`).

## 0.18.0

### Minor Changes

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

## 0.17.1

### Patch Changes

- [#249](https://github.com/altalyst-solutions/hookify/pull/249) [`313cd1c`](https://github.com/altalyst-solutions/hookify/commit/313cd1c48ef2cb71486b50c7744d5858f79621d0) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - Corrected the documentation of `installMatchMedia` from `@altalyst/hookify/testing`: jsdom has its own `matchMedia` from version 31.1, but a test can't set what a query matches with it. The fake works as before.

## 0.17.0

### Minor Changes

- [#228](https://github.com/altalyst-solutions/hookify/pull/228) [`bdf6d65`](https://github.com/altalyst-solutions/hookify/commit/bdf6d65c9ca76ea8b9882e18a899fb074b9f22e3) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - Add `useFocusWithin`, a hook that tells whether focus is on an element or anywhere inside it, like the CSS `:focus-within` selector but available in JavaScript. Moving focus between descendants does not count as leaving. It returns a `ref` and a `focused` flag, accepts `enabled` and `onFocusChange`, and resets itself if the element is removed while focused.

- [#231](https://github.com/altalyst-solutions/hookify/pull/231) [`ad648c3`](https://github.com/altalyst-solutions/hookify/commit/ad648c384d83070c587d8574fac1dbdf0cb3ddc0) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - Add `useKeyboardOpen`, a hook that tells whether an on-screen keyboard is probably open by comparing the visible area with the window, ignoring pinch-zoom. It returns a boolean, is hydration-safe, and accepts `enabled` and a `threshold` in pixels. The result is a heuristic: it returns `false` where the layout resizes with the keyboard.

- [#232](https://github.com/altalyst-solutions/hookify/pull/232) [`f2e17b2`](https://github.com/altalyst-solutions/hookify/commit/f2e17b2b73b06897efe46ecff9b4cdf305af6a46) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - Add `useOverflows`, a hook that tells whether an element's content is larger than the element, for example to show a "Show more" button only when clamped text is actually cut off. It returns a `ref` and an `overflows` flag, checks the vertical axis by default or the horizontal or both, and measures again when the element is resized or its content changes. It accepts `axis`, `enabled` (the last answer is kept while disabled) and a `target` element or ref.

- [#230](https://github.com/altalyst-solutions/hookify/pull/230) [`6ebe291`](https://github.com/altalyst-solutions/hookify/commit/6ebe291fd77517c9e4367694e073d8750894fb64) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - Add `useVisualViewport`, a hook that returns the width, height, offsets and pinch-zoom scale of the visual viewport, the part of the page the user can see above an on-screen keyboard or when zoomed. It only reads, so it never changes the page or the scroll position, and it accepts `enabled` and a `defaultSize` for the server render. `@altalyst/hookify/testing` also gains `installVisualViewport`, a fake `window.visualViewport` for tests, since jsdom has none.

## 0.16.1

### Patch Changes

- [#226](https://github.com/altalyst-solutions/hookify/pull/226) [`4acf531`](https://github.com/altalyst-solutions/hookify/commit/4acf53125f97a4ec0fc162ae270a40789edd6474) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - There are no code changes in this release. It publishes the same code again so that the stable documentation site is rebuilt from the new tag with the new changelog pages, which show the release notes of Hookify, the MCP server and the ESLint plugin on the site, and with the fix that stops the link next to a heading from overlapping the heading text.

## 0.16.0

### Minor Changes

- [#213](https://github.com/altalyst-solutions/hookify/pull/213) [`062fdf4`](https://github.com/altalyst-solutions/hookify/commit/062fdf46a04dc898b91ed81e78234a76381e848e) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - Add `useElapsed`, a hook that returns `true` once a condition has stayed `true` for a given number of milliseconds, and `false` again as soon as it stops. Use it to show a "this is taking longer than usual" message, or to show a spinner only if a request is not fast.

- [#212](https://github.com/altalyst-solutions/hookify/pull/212) [`e698359`](https://github.com/altalyst-solutions/hookify/commit/e698359af1440347091d7941de3ded3a0aa57df7) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - Add `useHotkey`, a hook that runs a function when a keyboard shortcut such as `"mod+k"` is pressed. `mod` means Cmd on a Mac and Ctrl elsewhere. It accepts one shortcut or an array, ignores shortcuts typed into form fields and the repeated presses of a held key unless you opt in, and can listen on an element, a ref, `document` or `window`.

- [#210](https://github.com/altalyst-solutions/hookify/pull/210) [`6674485`](https://github.com/altalyst-solutions/hookify/commit/667448595bbd26297f942b8173e6974b9b8d68a3) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - Add `useHydrated`, a hook that returns `false` on the server and during hydration and `true` once the page is live in the browser. Use it to leave out markup that needs a script until hydration, or to show a browser-only value without a hydration mismatch.

- [#215](https://github.com/altalyst-solutions/hookify/pull/215) [`4e111be`](https://github.com/altalyst-solutions/hookify/commit/4e111bee2ebcf1f60288c7799343d3d559b9a793) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - **Breaking:** remove the deprecated `useDebounce` and `useThrottle` hooks and the deprecated `UseThrottleOptions` type, which were announced for removal in 0.16.0. Replace `useDebounce` with `useDebouncedCallback` (same arguments and behavior), `useThrottle` with `useThrottledValue` (same arguments and behavior) and `UseThrottleOptions` with `UseThrottledValueOptions`. The `hookify/no-deprecated-hooks` rule in `@altalyst/eslint-plugin-hookify` migrates all three with `eslint --fix`.

## 0.15.2

### Patch Changes

- [#207](https://github.com/altalyst-solutions/hookify/pull/207) [`bda2bfb`](https://github.com/altalyst-solutions/hookify/commit/bda2bfb661a8dd50bc33500b943c39668511e513) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - There are no code changes in this release. It publishes the same code again so that the stable documentation site is rebuilt from the new tag with the restructured documentation site, in which the source link on each hook page now points at the source of the released version instead of the `main` branch.

## 0.15.1

### Patch Changes

- [#199](https://github.com/altalyst-solutions/hookify/pull/199) [`bd693bd`](https://github.com/altalyst-solutions/hookify/commit/bd693bd017e1d7173b626a015b16add4c96cbca3) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - The README shown on the npm pages now uses the indigo badge colour of the redesigned documentation site. There are no code changes.

## 0.15.0

### Minor Changes

- [#168](https://github.com/altalyst-solutions/hookify/pull/168) [`d84f3ac`](https://github.com/altalyst-solutions/hookify/commit/d84f3ac3033f503ead83c6bd9b06ab2d469408e8) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - Announces that the deprecated `useDebounce`, `useThrottle` and `UseThrottleOptions` will be removed in version 0.16.0. They keep working exactly as before until then. Use `useDebouncedCallback`, `useThrottledValue` and `UseThrottledValueOptions` instead, which are drop-in replacements with the same arguments. The deprecation notes, the hook pages and the README now give the version, so you have a release to migrate in. If you use `@altalyst/eslint-plugin-hookify`, `hookify/no-deprecated-hooks` rewrites them for you with `eslint --fix`.

## 0.14.0

### Minor Changes

- [#154](https://github.com/altalyst-solutions/hookify/pull/154) [`76fb84b`](https://github.com/altalyst-solutions/hookify/commit/76fb84bbf92981e517c20d216b6c41c1f4eabed5) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - `@altalyst/hookify/testing` now also fakes the Web Locks API and `BroadcastChannel`, so components that use `useWebLock` or `useTabLeader` can be tested. `installWebLocks()` replaces `navigator.locks` with an in-memory lock manager that follows the real queueing rules: requests are granted in order per name, shared locks run together, `ifAvailable`, `steal` and an abort `signal` work, and invalid option combinations reject. Its controller lists the `held` and `pending` locks and every `request`, `hold(name, mode)` takes a lock as another tab would and returns a `release()`, `releaseAll()` frees locks, and `failNext()` makes the next request reject. `installBroadcastChannel()` replaces `BroadcastChannel` with a fake that delivers structured clones to other open channels with the same name, never back to the sender. `peer(name)` returns a stand-in for another tab that can `post()` messages and records what it `received`. Both return a controller with `restore()`.

- [#152](https://github.com/altalyst-solutions/hookify/pull/152) [`c1c03f9`](https://github.com/altalyst-solutions/hookify/commit/c1c03f946395743b45fb791064a654e7ff929650) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - `@altalyst/hookify/testing` now also fakes `matchMedia` and the document's visibility. `installMatchMedia({ matches })` replaces `window.matchMedia`: `setMatches(query, matches)` changes a query and fires `change` on its lists, which support both `addEventListener` and the deprecated `addListener`. `installDocumentVisibility({ visibilityState })` controls `document.visibilityState` and `document.hidden`, and `setVisibility(state)` fires `visibilitychange`. Both expose `listenerCount`, `listenersAdded` and `listenersRemoved`, so a test can check that a component subscribes and cleans up, and both return a controller with `restore()`.

- [#153](https://github.com/altalyst-solutions/hookify/pull/153) [`b9ddd13`](https://github.com/altalyst-solutions/hookify/commit/b9ddd1337dfed8970b122d26be013c5cf1be4ccb) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - `@altalyst/hookify/testing` now also fakes web storage and the clipboard. `createMemoryStorage()` is an in-memory `Storage` that can enforce a `quota` and throw a real `QuotaExceededError`; `installLocalStorage()` and `installSessionStorage()` put one on the window, and can make the global throw a `SecurityError` as when storage is blocked. `dispatchStorageEvent(key, newValue, storage)` simulates another tab changing storage, so cross-tab sync can be tested without writing events by hand. `installClipboard()` replaces `navigator.clipboard`, records what was written, can deny permission with a `NotAllowedError`, and can fail or hold calls in flight with `failNext()` and `deferNext()`.

- [#149](https://github.com/altalyst-solutions/hookify/pull/149) [`5245307`](https://github.com/altalyst-solutions/hookify/commit/52453075020a2f5631649334968b133b12196f23) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - Adds `@altalyst/hookify/testing`, a separate entry with test helpers that don't depend on any test runner. It starts with fakes for `IntersectionObserver` and `ResizeObserver`, which jsdom doesn't implement: `installIntersectionObserver()` and `installResizeObserver()` put a fake on the global and return a controller to `trigger()` entries, inspect the observers that were created, and `restore()` the global. `createIntersectionObserverEntry()` and `createResizeObserverEntry()` build entries for tests. The main `@altalyst/hookify` bundle is unchanged.

## 0.13.1

### Patch Changes

- [#136](https://github.com/altalyst-solutions/hookify/pull/136) [`b9d68ba`](https://github.com/altalyst-solutions/hookify/commit/b9d68ba85f49af5ece8e6de60fa15a4e482dc1da) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - The ES and CommonJS bundles now start with the `"use client"` directive, so React Server Component frameworks such as the Next.js App Router treat `@altalyst/hookify` as client code. Calling a hook from a Server Component now fails with a clear "is on the client" error instead of an obscure `useState is not a function` TypeError. Hooks still only run in Client Components, so put the components that call them in a file marked `"use client"`.

## 0.13.0

### Minor Changes

- [#119](https://github.com/altalyst-solutions/hookify/pull/119) [`2958315`](https://github.com/altalyst-solutions/hookify/commit/2958315f4e4d59ba8574da100a585e6358fc6ed6) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - Add `useFrecency` hook, which ranks items by how often and how recently they were used, for command palettes, recent items and suggestions. `record` counts a use, `rank` sorts a list of ids with the most used and most recent first, `score` reads one score, and `remove` and `clear` forget items. Scores decay exponentially with a configurable `halfLifeMs`, the least used items are dropped past `maxItems`, a custom `now` makes tests deterministic, and `storage` picks where the scores are kept. They are saved through `usePersistedState`, so they survive reloads and stay in sync across tabs, and corrupt or missing storage starts empty.

- [#117](https://github.com/altalyst-solutions/hookify/pull/117) [`57b2037`](https://github.com/altalyst-solutions/hookify/commit/57b2037ef40a1c40e1355fae2a8ace577ac23107) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - Add `useImpression` hook, which calls a callback once an element has been at least `threshold` visible for at least `minDurationMs`, for analytics, "mark as read" and ad-view tracking. Leaving the viewport before the time is up resets the timer, and time in a hidden tab does not count. It reports once per element by default (`once: false` reports again after the element leaves and re-enters), supports `root`, `rootMargin` and `enabled`, always calls the latest callback without re-observing, never re-renders your component, and does nothing on the server or where `IntersectionObserver` is unavailable.

- [#118](https://github.com/altalyst-solutions/hookify/pull/118) [`6e28492`](https://github.com/altalyst-solutions/hookify/commit/6e284924d5c49da1188fd7832e0d9b2155f0c67a) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - Add `useIsStuck` hook, which tells whether a `position: sticky` element is currently stuck, so sticky headers, toolbars and action bars can gain a shadow or border only while pinned. It uses an `IntersectionObserver` on a hidden zero-size marker instead of a scroll listener. It supports all four sides (`top`, `bottom`, `left`, `right`), an `offset` for the sticky distance, a custom scroll container as `root` and `enabled`, re-renders only when the stuck state changes, and reports `false` on the server and where `IntersectionObserver` is unavailable.

- [#115](https://github.com/altalyst-solutions/hookify/pull/115) [`cf1d9e0`](https://github.com/altalyst-solutions/hookify/commit/cf1d9e0b5024f0def660078d09e961901669b6eb) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - Add `useNow` hook, which returns the current time in milliseconds and re-renders at a given interval. Every component with the same interval shares one timer, so many "5 min ago" labels cost a single `setInterval`; it starts with the first consumer and stops with the last. Ticks pause while the tab is hidden and refresh on return (`pauseWhenHidden`), `enabled: false` stops updating, and `serverNow` gives identical markup during server rendering and hydration. It is built on `useSyncExternalStore`, so it never tears and is safe under `StrictMode`.

- [#114](https://github.com/altalyst-solutions/hookify/pull/114) [`1d41626`](https://github.com/altalyst-solutions/hookify/commit/1d41626816bc25b43b9a31442a46b8847d4fc63c) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - Add `useRateLimitedCallback` hook, which returns a stable function that runs a callback at most `limit` times per `windowMs` using a token bucket, so bursts are allowed but the average rate is capped. Excess calls are dropped (default) or queued and run in order as tokens refill (`overflow: "queue"`, with an optional `maxQueue`), `onLimited` receives dropped calls, and the function reports whether a call ran or was queued. It also exposes `cancel`, `remaining` and `pending`, always runs the latest callback and options, and clears its queue and timer on unmount.

- [#113](https://github.com/altalyst-solutions/hookify/pull/113) [`ec5c35e`](https://github.com/altalyst-solutions/hookify/commit/ec5c35e436ca5108c0effeb9e7d83f4e1933e7b8) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - Add `useTabLeader` hook, which elects one browser tab as the leader among all tabs of the same origin, so polling, websockets or syncs run in a single tab. It exposes `isLeader`, `leaderId`, `id` and a `broadcast` function, supports `enabled`, `onElected`, `onDemoted` and `onMessage` options, hands leadership to another tab when the leader closes or crashes, and elects with Web Locks, falling back to a `BroadcastChannel` heartbeat and then to treating the page as a single tab.

- [#111](https://github.com/altalyst-solutions/hookify/pull/111) [`6d1e6ef`](https://github.com/altalyst-solutions/hookify/commit/6d1e6ef5fde8984266b404bbffaa72639ed66c88) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - Add `useWebLock` hook, which runs async work under a named lock from the Web Locks API so only one tab (or any number, in `shared` mode) executes it at a time. It exposes `run`, `isHeld` and `isPending`, supports `mode`, `ifAvailable` and `steal` options with per-call overrides and an abort `signal`, aborts pending lock requests on unmount, and falls back to running the work directly when `navigator.locks` is unavailable.

## 0.12.0

### Minor Changes

- [#98](https://github.com/altalyst-solutions/hookify/pull/98) [`549e3c1`](https://github.com/altalyst-solutions/hookify/commit/549e3c14aced8fa2a19edad6d60abaf22b598a9d) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - Add `useAsync`, a hook that runs any async function and tracks its `status`, `data` and `error`. It supports typed arguments, an optional `immediate` run on mount, `onSuccess` and `onError` callbacks and `initialData`. Only the latest run updates the state, `run` never rejects, and `run` and `reset` keep a stable identity.

- [#89](https://github.com/altalyst-solutions/hookify/pull/89) [`fb19066`](https://github.com/altalyst-solutions/hookify/commit/fb19066945db7ad4858eaa620d9e47bc158ecb88) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - Add `useDebouncedCallback`, a debounced callback hook with a stable identity, `cancel`, `flush` and `isPending` controls, and `leading`, `trailing` and `flushOnUnmount` options.

- [#102](https://github.com/altalyst-solutions/hookify/pull/102) [`a08b30d`](https://github.com/altalyst-solutions/hookify/commit/a08b30dccd4ea503f74eeb346c9f222a25529ee0) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - Add `useDebouncedValue`, which returns a copy of a value that only updates once the value has stopped changing for a given delay. It is the value counterpart to `useDebouncedCallback` and the debounce counterpart to `useThrottledValue`.

- [#95](https://github.com/altalyst-solutions/hookify/pull/95) [`6c756a0`](https://github.com/altalyst-solutions/hookify/commit/6c756a0a6b5172673e713dee939072d9dc8db4de) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - Add `useElementSize`, a `ResizeObserver`-based hook that returns an element's `width` and `height` as state. It exposes a stable callback `ref` that also works with conditionally rendered elements, re-renders only when the size changes, supports `content-box` and `border-box` measurement, an `onResize` callback with the raw `ResizeObserverEntry`, and a `defaultSize` for server rendering.

- [#97](https://github.com/altalyst-solutions/hookify/pull/97) [`8e60af3`](https://github.com/altalyst-solutions/hookify/commit/8e60af387fa8a1a62b8e602ec53597557d0d10fd) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - Add `useIntersectionObserver`, a hook that tracks whether an element is visible in the viewport or a scroll container using an `IntersectionObserver`. It returns `isIntersecting` and the raw `IntersectionObserverEntry` as state, with a stable callback `ref` that also works with conditionally rendered elements. It supports `root`, `rootMargin` and `threshold` (inline arrays are safe), an `onChange` callback for every raw entry, `once` for lazy-loading and reveal-once effects, `enabled` to pause, and `defaultIsIntersecting` for server rendering, and it is safe to use during server rendering.

- [#91](https://github.com/altalyst-solutions/hookify/pull/91) [`bfbdecd`](https://github.com/altalyst-solutions/hookify/commit/bfbdecdcfa528f03a772a5cd5e2adbd0b1366889) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - Add `useIsomorphicLayoutEffect`, a drop-in replacement for `useLayoutEffect` that falls back to `useEffect` where there is no DOM, avoiding the server-rendering warning in React 18.

- [#96](https://github.com/altalyst-solutions/hookify/pull/96) [`e255b34`](https://github.com/altalyst-solutions/hookify/commit/e255b34d07998bacb213fc32d5375e111107301f) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - Add `useResizeObserver`, a low-level `ResizeObserver` hook that runs a callback with the raw `ResizeObserverEntry` whenever an element is resized. It exposes a stable callback `ref` that also works with conditionally rendered elements, never re-renders on its own, always calls the latest callback without re-observing, supports any observed `box` (including `device-pixel-content-box`), can be paused with `enabled: false`, and is safe to use during server rendering.

- [#93](https://github.com/altalyst-solutions/hookify/pull/93) [`50e2650`](https://github.com/altalyst-solutions/hookify/commit/50e265088e121ade81ab4cdadb157938a6559372) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - Add `useStableCallback`, a hook that returns a function with a permanent identity that always calls the latest callback. It passes through arguments, `this` and return values, and accepts an optional (`null` or `undefined`) callback.

- [#94](https://github.com/altalyst-solutions/hookify/pull/94) [`83a2844`](https://github.com/altalyst-solutions/hookify/commit/83a28441767035df2b506a11b645555a945d3cc0) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - Add `useTimeout`, a declarative `setTimeout` hook. It always calls the latest callback, pauses when the delay is `null`, clears itself on unmount, and returns stable `start`, `cancel` and `isPending` controls, with an `autoStart: false` option to start the timer on demand.

- [#102](https://github.com/altalyst-solutions/hookify/pull/102) [`a08b30d`](https://github.com/altalyst-solutions/hookify/commit/a08b30dccd4ea503f74eeb346c9f222a25529ee0) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - Deprecate `useDebounce` in favor of `useDebouncedCallback`, which takes the same arguments. `useDebounce` is now an alias of it, so a pending call runs the latest callback instead of the one captured when it was scheduled, the returned function keeps a stable identity, and it gains `cancel`, `flush` and `isPending`. The alias will be removed in a future release.

- [#102](https://github.com/altalyst-solutions/hookify/pull/102) [`625502d`](https://github.com/altalyst-solutions/hookify/commit/625502d5a8001ed966ac019d9ea728be73deb5a5) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - Export the `UseDocVisibleOptions` and `UseMountedOptions` types so they can be used to type your own wrappers.

- [#102](https://github.com/altalyst-solutions/hookify/pull/102) [`a08b30d`](https://github.com/altalyst-solutions/hookify/commit/a08b30dccd4ea503f74eeb346c9f222a25529ee0) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - Rename `useThrottle` to `useThrottledValue` (and `UseThrottleOptions` to `UseThrottledValueOptions`) so the name says it throttles a value, matching `useDebouncedValue` and `useDebouncedCallback`. The old names remain as deprecated aliases with the same behavior and will be removed in a future release.

- [#102](https://github.com/altalyst-solutions/hookify/pull/102) [`625502d`](https://github.com/altalyst-solutions/hookify/commit/625502d5a8001ed966ac019d9ea728be73deb5a5) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - `useApi` now aborts the request in flight through an `AbortSignal` when its inputs change, `refetch` is called again, or the component unmounts, and only the latest request can update the state, so a slow, outdated response can no longer overwrite a newer one. `204` and `205` responses resolve to `null` instead of failing to parse, the `PATCH` method is accepted, and `UseApiOptions` and `UseApiReturn` are now exported. Because `fetch` now receives a `signal`, tests that assert the exact `fetch` options should use `expect.objectContaining`.

- [#102](https://github.com/altalyst-solutions/hookify/pull/102) [`f1d09bc`](https://github.com/altalyst-solutions/hookify/commit/f1d09bc73265a21a09a7e4841b7d8ffce796d126) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - Breaking: `useApi` now reports `error` as an `Error | null` instead of a `string | null`. A non-2xx response is reported as the new exported `ApiError`, which carries the `status` and the unread `response`, and network or JSON parse failures are reported as the original `Error`. The message for a failed status changed from `"Error: 404"` to `"Request failed with status 404"`. To migrate, render `error.message` instead of `error`, and check `error instanceof ApiError && error.status === 404` instead of parsing the string.

- [#109](https://github.com/altalyst-solutions/hookify/pull/109) [`e7ce3f9`](https://github.com/altalyst-solutions/hookify/commit/e7ce3f9a854a2ff99d293776fa93c56b9eb1ceb2) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - `usePersistedState` accepts an optional third argument, `{ storage }`, to persist to `sessionStorage` or any object with `getItem` and `setItem` instead of `localStorage` (the default). Syncing across tabs and between instances in the same tab only links instances that use the same key and the same storage. When `localStorage` can't be accessed at all (for example when the browser blocks it), the value is now kept in memory without logging an error on every update. The `PersistedStateStorage` and `UsePersistedStateOptions` types are exported.

- [#102](https://github.com/altalyst-solutions/hookify/pull/102) [`10dc7cb`](https://github.com/altalyst-solutions/hookify/commit/10dc7cbda044b9c89c95b0d2580371fe983c7127) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - Breaking: a canceled `useSequentialRequest` call now rejects with a standard `AbortError` (a `DOMException`, also passed to the signal as its `reason`) instead of `new Error("CanceledError")`. To migrate, replace `error.message !== "CanceledError"` checks with `!isAbortError(error)`, using the new exported `isAbortError` helper, which also recognizes the `AbortError` that `fetch` throws.

- [#102](https://github.com/altalyst-solutions/hookify/pull/102) [`625502d`](https://github.com/altalyst-solutions/hookify/commit/625502d5a8001ed966ac019d9ea728be73deb5a5) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - `useToggleState` now returns a third element, `setState`, for setting an explicit value such as `setOpen(false)`. Destructuring is unaffected, but code that annotates the result as `[boolean, () => void]`, or mocks it with a two-element tuple, needs the third element added.

### Patch Changes

- [#102](https://github.com/altalyst-solutions/hookify/pull/102) [`625502d`](https://github.com/altalyst-solutions/hookify/commit/625502d5a8001ed966ac019d9ea728be73deb5a5) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - Fix `useControlledState` dropping updates when an updater is called several times in one event: in uncontrolled mode, `setValue(n => n + 1)` twice now adds 2 instead of 1. `setValue` also keeps a stable identity and always calls the latest `onChange`.

- [#102](https://github.com/altalyst-solutions/hookify/pull/102) [`625502d`](https://github.com/altalyst-solutions/hookify/commit/625502d5a8001ed966ac019d9ea728be73deb5a5) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - Fix `useOutsideClick` calling the callback twice for a single tap on touch screens (once for `touchstart` and again for the emulated `click`). It also calls the latest callback without re-subscribing its listeners on every render.

- [#102](https://github.com/altalyst-solutions/hookify/pull/102) [`625502d`](https://github.com/altalyst-solutions/hookify/commit/625502d5a8001ed966ac019d9ea728be73deb5a5) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - Fix `usePersistedState` writing the previous value under a new key when `key` changes; it now loads the value stored under the new key, or `initialValue`. Removing the key or clearing storage in another tab now resets the value to `initialValue`, `sessionStorage` events are ignored, and instances that share a key in the same tab stay in sync.

- [#100](https://github.com/altalyst-solutions/hookify/pull/100) [`638ca35`](https://github.com/altalyst-solutions/hookify/commit/638ca356534981d02cb0e11525661b82e3a2eab2) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - Resolve the `minimatch` denial-of-service advisory (GHSA-g3hv-75wg-m249) in development dependencies by overriding `minimatch` to `^11.0.1`. This only affects the repository's tooling; the published package has no runtime dependencies and its behavior is unchanged.

- [#102](https://github.com/altalyst-solutions/hookify/pull/102) [`625502d`](https://github.com/altalyst-solutions/hookify/commit/625502d5a8001ed966ac019d9ea728be73deb5a5) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - `useLatest` now updates its ref in a layout effect, so callbacks read from effects, including those of child components, always see the latest value. Hooks that kept their own copy of this pattern now use the shared `useLatest`.

## 0.11.0

### Minor Changes

- [#85](https://github.com/altalyst-solutions/hookify/pull/85) [`f557f35`](https://github.com/altalyst-solutions/hookify/commit/f557f350b439bbf4d0924ec3632c03b06a31d83f) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - Add `useCooldown`, a whole-second countdown hook with `start`, `reset`, `isActive`, `autoStart` and `onComplete` for resend and retry buttons.

## 0.10.0

### Minor Changes

- [#83](https://github.com/altalyst-solutions/hookify/pull/83) [`55d3447`](https://github.com/altalyst-solutions/hookify/commit/55d3447f3f66e360aefea2b51073dc467a42443b) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - Add `useClipboard` hook, which copies text with the Clipboard API and exposes a temporary `copied` state, an `error` state, a `reset` function, a configurable `timeout`, and `onCopy`/`onError` callbacks.

- [#81](https://github.com/altalyst-solutions/hookify/pull/81) [`be59751`](https://github.com/altalyst-solutions/hookify/commit/be597517fa04c8b9f764c1416bcbf7d4b5395ce0) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - Add `useMediaQuery` hook, which subscribes to a CSS media query and returns whether it matches. It is hydration-safe via `useSyncExternalStore`, supports a `defaultValue` for the server and an `onChange` callback, and falls back gracefully when `matchMedia` is unavailable.

### Patch Changes

- [#84](https://github.com/altalyst-solutions/hookify/pull/84) [`9def775`](https://github.com/altalyst-solutions/hookify/commit/9def775bddc01a755aa5a47a13aa9c4bf8e80a65) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - Fix `useEffectAfterMount` running its callback on every re-render when `deps` was an inline array. It now compares the items in `deps` like `useEffect`, so the callback only runs after mount and when a dependency actually changes.

## 0.9.0

### Minor Changes

- [#78](https://github.com/altalyst-solutions/hookify/pull/78) [`d59fbea`](https://github.com/altalyst-solutions/hookify/commit/d59fbea6c0ed6c7ccf1eed7a9d207b8a1ed88f83) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - Add `useEventListener` hook that attaches a typed, auto-cleaned event listener to `window`, `document`, an element, a ref, or any `EventTarget`.

- [#80](https://github.com/altalyst-solutions/hookify/pull/80) [`f65bd71`](https://github.com/altalyst-solutions/hookify/commit/f65bd71dc6a29e274e13e7750515296f51afcad0) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - Add `useInterval` hook, a declarative `setInterval` that can be paused with a `null` delay, always calls the latest callback, and supports an `immediate` option.

- [#74](https://github.com/altalyst-solutions/hookify/pull/74) [`827e5cd`](https://github.com/altalyst-solutions/hookify/commit/827e5cd96b198caec54b861e0cbda82c47d35673) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - Add `useLatest` hook that returns a stable ref holding the latest value.

- [#77](https://github.com/altalyst-solutions/hookify/pull/77) [`661a125`](https://github.com/altalyst-solutions/hookify/commit/661a125338d9e2078d708878dd6f2e7da037abe2) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - Add `usePrevious` hook that returns the value from the previous render, with an optional `initialValue`.

- [#79](https://github.com/altalyst-solutions/hookify/pull/79) [`9ad599b`](https://github.com/altalyst-solutions/hookify/commit/9ad599bd21eb47967709aca07c37bec3d55cfb1b) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - Add `useThrottle` hook that returns a value updated at most once per interval, with `leading` and `trailing` options.

## 0.8.2

### Patch Changes

- [#71](https://github.com/altalyst-solutions/hookify/pull/71) [`5e568b1`](https://github.com/altalyst-solutions/hookify/commit/5e568b1f1476810a4b8fee1330d8dd3e2adc18c8) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - Clean up the doc comments shipped in the type declarations so editor hovers and the API reference read cleanly: braced types are removed from `@param` and `@returns` (the signatures already carry them), `@template` becomes `@typeParam`, and code examples are tagged `tsx` or `ts`. The `useApi` example is now a proper fenced code block. No runtime or type changes.

## 0.8.1

### Patch Changes

- [#68](https://github.com/altalyst-solutions/hookify/pull/68) [`0f3cbe1`](https://github.com/altalyst-solutions/hookify/commit/0f3cbe13a65cf97240320da545eec1d77a648972) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - Stop writing to or reading refs during render in `useMounted`, `useControlledState` and `useAutofillSubmit`, and stop setting state synchronously inside an effect in `useApi`, so the hooks are safe under concurrent rendering and the React Compiler. Behaviour is otherwise unchanged; `useApi` now also resets to `loading` immediately when the URL or options change.

  `useApi` also no longer refetches in a loop when `headers` is passed as an inline object; headers are now compared by value.

## 0.8.0

### Minor Changes

- [#64](https://github.com/altalyst-solutions/hookify/pull/64) [`64f09ca`](https://github.com/altalyst-solutions/hookify/commit/64f09cabce9e3cc73585b47b7026981af9da0203) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - Support React 19 alongside React 18. The `react` and `react-dom` peer dependency range is now `^18.0.0 || ^19.0.0`, and a couple of hook signatures were adjusted to type-check against both `@types/react` 18 and 19.

### Patch Changes

- [#64](https://github.com/altalyst-solutions/hookify/pull/64) [`ad20bf2`](https://github.com/altalyst-solutions/hookify/commit/ad20bf2562c8a0aa3ec4596bf0ec141b2b94a32c) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - Fix `useEffectAfterMount` calling its callback on the initial mount when rendered inside React `StrictMode`.

## 0.7.0

### Minor Changes

- [#61](https://github.com/altalyst-solutions/hookify/pull/61) [`ccfd349`](https://github.com/altalyst-solutions/hookify/commit/ccfd34967247fb9ac4a9aa4ee490d25cf54830fa) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - Improve package output for bundlers and Node. The UMD build (`hookify.umd.cjs`) is replaced by a CommonJS build (`hookify.cjs`) alongside the ES module build, a `.d.cts` types file is now shipped for CommonJS consumers, and an `exports` map plus `"sideEffects": false` are added so unused hooks are reliably tree-shaken. Script-tag usage via the global `hookify` is no longer available; use an ESM CDN or an import map instead.

## 0.6.0

### Minor Changes

- [#59](https://github.com/altalyst-solutions/hookify/pull/59) [`70ae856`](https://github.com/altalyst-solutions/hookify/commit/70ae856d8e782d4d2fdacefbe7164520278cfc8e) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - Add `useAutofillSubmit`, a hook that submits a form as soon as a password manager fills it. It is fully typed (field names are inferred as literals) and configurable through `enabled`, `pollInterval`, `interactionEvents`, `requireInteraction`, `isFilled`, `onAutofill` (can veto) and `submit`, and returns `rearm`, `disarm` and `isArmed` controls.

## 0.5.5

### Patch Changes

- [#54](https://github.com/altalyst-solutions/hookify/pull/54) [`09fc901`](https://github.com/altalyst-solutions/hookify/commit/09fc9012aa5d0cfec6941145f78c5c64d09afbc0) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - Fix `react-hooks/exhaustive-deps` issues in `useApi` and `useMounted`. `useApi`'s `refetch` now keeps a stable identity until `url`, `method`, `headers`, or `body` change, and `useMounted` now calls the latest `onMount`/`onUnmount` callbacks instead of the ones from the first render.

## 0.5.4

### Patch Changes

- [#50](https://github.com/altalyst-solutions/hookify/pull/50) [`6de3e7e`](https://github.com/altalyst-solutions/hookify/commit/6de3e7e46893dc1a9173f000aa69a9acf0adc7df) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - Use the default `GITHUB_TOKEN` for the release workflow now that branch protection only targets `main`, instead of a personal-account PAT. Release pull requests, commits, and tags will now be attributed to `github-actions[bot]`.

## 0.5.3

### Patch Changes

- [#48](https://github.com/altalyst-solutions/hookify/pull/48) [`2f47515`](https://github.com/altalyst-solutions/hookify/commit/2f47515e0d20a3c07ce9516f7ea0c7d62165b484) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - Fix release automation so published versions correctly get a git tag and GitHub release. `changesets/action@v1` detected releases by matching a CLI output string that `@changesets/cli@3.0.3` no longer prints, silently skipping the tag/release step; upgrading to `changesets/action@v2` fixes this.

## 0.5.2

### Patch Changes

- [#46](https://github.com/altalyst-solutions/hookify/pull/46) [`8baf00f`](https://github.com/altalyst-solutions/hookify/commit/8baf00fffc6fc735218fec7f00b2906951f5d56b) Thanks [@sleepinzombie](https://github.com/sleepinzombie)! - Add npm package metadata (`description`, `keywords`, `homepage`, `bugs`, `author`) to improve discoverability on npm and GitHub.

## 0.5.1 - 2026-09-24

### Changed

- Add prepare-pr skill and document it in CONTRIBUTING
- Add follow-up PR detection to prepare-pr skill
- Separate PR title from body in prepare-pr skill

## 0.5.0 - 2026-09-24

### Changed

- Add MIT license
- Rewrite README with badges, features, and hook reference
- Add contributing guide, code of conduct, security policy, and changelog
- Add issue and pull request templates
- Fix stale hook demo and API reference links in getting started guide
- Automate CHANGELOG.md updates on release

## 0.4.0

### Added

- `useApi`, `useControlledState`, `useDebounce`, `useDocVisible`,
  `useEffectAfterMount`, `useMounted`, `useOutsideClick`,
  `usePersistedState`, `useSequentialRequest`, and `useToggleState` hooks.
- Docusaurus documentation site with live, editable demos and a
  TypeDoc-generated API reference for every hook.

[0.5.1]: https://github.com/altalyst-solutions/hookify/compare/0.5.0...0.5.1
[0.5.0]: https://github.com/altalyst-solutions/hookify/compare/0.4.0...0.5.0
[0.4.0]: https://github.com/altalyst-solutions/hookify/releases/tag/0.4.0
