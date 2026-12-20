import { useCallback, useSyncExternalStore } from "react";

/** The default for {@link UseKeyboardOpenOptions.threshold}, in CSS pixels. */
const DEFAULT_THRESHOLD = 120;

/** Options for {@link useKeyboardOpen}. */
export interface UseKeyboardOpenOptions {
  /**
   * Whether to track the keyboard. While `false` nothing is listened for and
   * the hook returns `false`. Default is `true`.
   */
  enabled?: boolean;
  /**
   * How much shorter than the window the visible area must be, in CSS pixels,
   * before it counts as an on-screen keyboard. Small differences come from
   * browser toolbars that collapse as the page scrolls, so a value that is too
   * low reports a keyboard that isn't there. Default is `120`.
   */
  threshold?: number;
}

/**
 * Whether the visible area is shorter than the window by more than a threshold.
 *
 * @param threshold - The minimum difference in CSS pixels.
 * @returns `false` when there is no `window` or no `visualViewport`.
 */
const readKeyboardOpen = (threshold: number): boolean => {
  if (typeof window === "undefined" || !window.visualViewport) return false;

  const { height, scale } = window.visualViewport;
  // Pinch-zooming shrinks the visual viewport too, by the scale. Multiplying
  // it back gives the height at normal zoom, so zooming is not a keyboard.
  return window.innerHeight - height * scale > threshold;
};

/**
 * Subscribes to the events after which the result can change.
 *
 * @param notify - Called when the viewport or the window resizes.
 * @returns A function that unsubscribes.
 */
const subscribe = (notify: () => void): (() => void) => {
  if (typeof window === "undefined" || !window.visualViewport) {
    return () => {};
  }

  const viewport = window.visualViewport;
  viewport.addEventListener("resize", notify);
  window.addEventListener("resize", notify);
  return () => {
    viewport.removeEventListener("resize", notify);
    window.removeEventListener("resize", notify);
  };
};

/** Does nothing, for a hook that is disabled. */
const subscribeToNothing = (): (() => void) => () => {};

/** The snapshot used on the server and while a hook is disabled. */
const getClosedSnapshot = (): boolean => false;

/**
 * Tells whether an on-screen keyboard is probably open.
 *
 * Browsers have no event for the keyboard. This hook compares the visible area
 * (`window.visualViewport`) with the window (`window.innerHeight`) and reports
 * `true` when the visible area is shorter by more than `threshold`, ignoring
 * pinch-zoom. It is built on `useSyncExternalStore`, so the server and the
 * first client render both return `false` and React re-renders if the browser
 * disagrees. To get the visible size itself, use `useVisualViewport`.
 *
 * The result is a heuristic and can be wrong:
 *
 * - Some browsers, and pages that set `interactive-widget=resizes-content` in
 *   the viewport meta tag, resize the layout when the keyboard opens. The
 *   window shrinks with the visible area, so the difference stays near zero and
 *   the hook returns `false`.
 * - A hardware keyboard on a tablet shows no on-screen keyboard, so the hook
 *   returns `false`, which is right. A floating or split keyboard may be
 *   shorter than `threshold`, so it returns `false` too.
 * - Browsers without `window.visualViewport` always return `false`.
 *
 * @param options - See {@link UseKeyboardOpenOptions | UseKeyboardOpenOptions}.
 * @returns `true` while an on-screen keyboard is probably open.
 *
 * @example
 * ```tsx
 * const BottomBar = () => {
 *   const keyboardOpen = useKeyboardOpen();
 *
 *   // Hide the navigation while the user is typing.
 *   return keyboardOpen ? null : <nav>...</nav>;
 * };
 * ```
 *
 * @example
 * ```tsx
 * // A taller threshold for a layout with a large collapsing toolbar.
 * const keyboardOpen = useKeyboardOpen({ threshold: 200 });
 * ```
 *
 * @see {@link https://developer.mozilla.org/en-US/docs/Web/API/VisualViewport | VisualViewport}
 *
 * For a live, editable example, see the [useKeyboardOpen docs page](https://altalyst-solutions.github.io/hookify/hooks/use-keyboard-open).
 */
export const useKeyboardOpen = (options?: UseKeyboardOpenOptions): boolean => {
  const enabled = options?.enabled ?? true;
  const threshold = options?.threshold ?? DEFAULT_THRESHOLD;

  const getSnapshot = useCallback(
    () => (enabled ? readKeyboardOpen(threshold) : false),
    [enabled, threshold]
  );

  return useSyncExternalStore(
    enabled ? subscribe : subscribeToNothing,
    getSnapshot,
    getClosedSnapshot
  );
};
