import { useEffect, useRef, useSyncExternalStore } from "react";

import { useLatest } from "./use-latest";

/** Options for {@link useOnline}. */
export interface UseOnlineOptions {
  /**
   * Called with the new value when the browser goes online or offline. It isn't
   * called on mount, except when a server-rendered page hydrates in a browser
   * that is already offline, because the value changes from the assumed `true`.
   * The latest function is always used, without subscribing again. Default is
   * `undefined`.
   */
  onChange?: (isOnline: boolean) => void;
}

/**
 * Listens for the browser going online or offline.
 *
 * It lives outside the hook so its identity is stable, which keeps
 * `useSyncExternalStore` from subscribing again on every render.
 *
 * @param listener - Called on every `online` and `offline` event.
 * @returns A function that removes the listeners.
 */
const subscribe = (listener: () => void): (() => void) => {
  window.addEventListener("online", listener);
  window.addEventListener("offline", listener);
  return () => {
    window.removeEventListener("online", listener);
    window.removeEventListener("offline", listener);
  };
};

/**
 * Reads whether the browser says it is online.
 *
 * @returns The value of `navigator.onLine`.
 */
const getSnapshot = (): boolean => navigator.onLine;

/**
 * The value used on the server and during hydration, where there is no
 * connection to ask about.
 *
 * @returns Always `true`, so a server-rendered page doesn't show an offline
 * state to everyone.
 */
const getServerSnapshot = (): boolean => true;

/**
 * Tells whether the browser is online, and re-renders when that changes.
 *
 * It reads `navigator.onLine` and listens for the `online` and `offline` events
 * with `useSyncExternalStore`. Use it to show an offline notice, disable actions
 * that need the network, or retry them when the connection returns.
 *
 * `false` is reliable: the browser has no network connection. `true` is not a
 * promise that requests will succeed. The device may be on a network with no
 * internet access, behind a captive portal, or unable to reach your server, so
 * still handle failed requests. The hook doesn't send any request to check.
 *
 * On the server and during hydration the value is `true`. A browser that is
 * offline updates right after hydration. The listeners are removed on unmount.
 *
 * @param options - See {@link UseOnlineOptions | options}.
 * @returns `false` while the browser is offline, otherwise `true`.
 *
 * @example
 * ```tsx
 * const isOnline = useOnline();
 *
 * return <button disabled={!isOnline}>Save</button>;
 * ```
 *
 * @example
 * ```ts
 * // Send what failed once the connection is back
 * useOnline({
 *   onChange: (isOnline) => {
 *     if (isOnline) retryFailedSaves();
 *   },
 * });
 * ```
 *
 * @see [Navigator.onLine](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/onLine)
 *
 * For a live, editable example, see the [useOnline docs page](https://altalyst-solutions.github.io/hookify/hooks/use-online).
 */
export const useOnline = (options?: UseOnlineOptions): boolean => {
  /** Whether the browser says it is online. */
  const isOnline = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );
  /** The latest `onChange`, so a new function doesn't run the effect again. */
  const onChangeRef = useLatest(options?.onChange);
  /** The value `onChange` last saw, which keeps it quiet on mount. */
  const previousRef = useRef(isOnline);

  useEffect(() => {
    if (previousRef.current === isOnline) return;
    previousRef.current = isOnline;
    onChangeRef.current?.(isOnline);
  }, [isOnline, onChangeRef]);

  return isOnline;
};
