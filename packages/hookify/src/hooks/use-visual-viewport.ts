import { useCallback, useMemo, useSyncExternalStore } from "react";

/** The size and position of the visual viewport. */
export interface VisualViewportState {
  /** Width of the visible area in CSS pixels, excluding scrollbars. */
  width: number;
  /** Height of the visible area in CSS pixels, excluding scrollbars. */
  height: number;
  /**
   * Distance in CSS pixels from the left edge of the layout viewport to the
   * left edge of the visible area. Non-zero when the user has pinch-zoomed or
   * panned.
   */
  offsetLeft: number;
  /**
   * Distance in CSS pixels from the top edge of the layout viewport to the top
   * edge of the visible area. Non-zero when the user has pinch-zoomed or
   * panned, or when an on-screen keyboard pushes the page up.
   */
  offsetTop: number;
  /** The pinch-zoom factor. `1` when the page is not zoomed. */
  scale: number;
}

/** Options for {@link useVisualViewport}. */
export interface UseVisualViewportOptions {
  /**
   * Whether to track the visual viewport. While `false` nothing is listened
   * for and the fallback state is returned. Default is `true`.
   */
  enabled?: boolean;
  /**
   * The width and height reported on the server, during hydration, while
   * disabled and whenever `window.visualViewport` is unavailable. The offsets
   * are `0` and the scale is `1`. Default is `{ width: 0, height: 0 }`.
   */
  defaultSize?: Pick<VisualViewportState, "width" | "height">;
}

/** The last state read from the browser, so an unchanged viewport returns the same object. */
let lastState: VisualViewportState | null = null;

/**
 * Reads the visual viewport.
 *
 * @returns The current state, or `null` when there is no `window` or the
 * browser has no `visualViewport`. The same object is returned for as long as
 * no value changes, which `useSyncExternalStore` needs to avoid extra renders.
 */
const readViewport = (): VisualViewportState | null => {
  if (typeof window === "undefined" || !window.visualViewport) return null;

  const { width, height, offsetLeft, offsetTop, scale } = window.visualViewport;
  const last = lastState;
  if (
    last &&
    last.width === width &&
    last.height === height &&
    last.offsetLeft === offsetLeft &&
    last.offsetTop === offsetTop &&
    last.scale === scale
  ) {
    return last;
  }

  lastState = { width, height, offsetLeft, offsetTop, scale };
  return lastState;
};

/**
 * Subscribes to changes of the visual viewport.
 *
 * @param notify - Called whenever the viewport resizes or scrolls.
 * @returns A function that unsubscribes.
 */
const subscribe = (notify: () => void): (() => void) => {
  const viewport = typeof window === "undefined" ? null : window.visualViewport;
  if (!viewport) return () => {};

  viewport.addEventListener("resize", notify);
  viewport.addEventListener("scroll", notify);
  return () => {
    viewport.removeEventListener("resize", notify);
    viewport.removeEventListener("scroll", notify);
  };
};

/** Does nothing, for a hook that is disabled. */
const subscribeToNothing = (): (() => void) => () => {};

/**
 * Tracks the visual viewport: the part of the page the user can actually see.
 *
 * The visual viewport differs from the layout viewport (`window.innerWidth` and
 * `window.innerHeight`) when the user pinch-zooms, and on mobile browsers when
 * an on-screen keyboard or a collapsing toolbar covers part of the page. Use it
 * to keep a bar, sheet or dialog in the visible area, or to react to zoom.
 *
 * The hook is a reader: it never changes the page, the root element or the
 * scroll position. What to do with the numbers is up to you.
 *
 * - **Hydration-safe:** built on `useSyncExternalStore`, so the server and the
 *   first client render both use `defaultSize`, then React re-renders with the
 *   real values.
 * - **Stable:** the returned object keeps its identity until a value changes.
 * - **Graceful fallback:** when `window.visualViewport` is unavailable, the
 *   `defaultSize` state is returned, with offsets `0` and scale `1`.
 * - **Frequent updates:** the browser reports a pinch-zoom or a pan as a stream
 *   of events, and each one that changes a value re-renders. Keep the consumer
 *   cheap, or copy the value you need into a throttled one.
 *
 * @param options - See {@link UseVisualViewportOptions | UseVisualViewportOptions}.
 * @returns The visual viewport's `width`, `height`, `offsetLeft`, `offsetTop`
 * and `scale`.
 *
 * @example
 * ```tsx
 * const Sheet = ({ children }: { children: ReactNode }) => {
 *   const { height, offsetTop } = useVisualViewport();
 *
 *   // Keep the sheet's bottom edge on the bottom of the visible area, which
 *   // sits above an on-screen keyboard.
 *   return (
 *     <div style={{ position: "fixed", top: offsetTop, height }}>{children}</div>
 *   );
 * };
 * ```
 *
 * @example
 * ```tsx
 * const ZoomHint = () => {
 *   const { scale } = useVisualViewport({ defaultSize: { width: 360, height: 640 } });
 *
 *   return scale > 1 ? <button>Reset zoom</button> : null;
 * };
 * ```
 *
 * @see {@link https://developer.mozilla.org/en-US/docs/Web/API/VisualViewport | VisualViewport}
 *
 * For a live, editable example, see the [useVisualViewport docs page](https://altalyst-solutions.github.io/hookify/hooks/use-visual-viewport).
 */
export const useVisualViewport = (
  options?: UseVisualViewportOptions
): VisualViewportState => {
  const enabled = options?.enabled ?? true;
  const defaultWidth = options?.defaultSize?.width ?? 0;
  const defaultHeight = options?.defaultSize?.height ?? 0;

  /** The state used when there is nothing to read, kept stable between renders. */
  const fallback = useMemo<VisualViewportState>(
    () => ({
      width: defaultWidth,
      height: defaultHeight,
      offsetLeft: 0,
      offsetTop: 0,
      scale: 1,
    }),
    [defaultWidth, defaultHeight]
  );

  const getSnapshot = useCallback(
    () => (enabled ? (readViewport() ?? fallback) : fallback),
    [enabled, fallback]
  );
  const getServerSnapshot = useCallback(() => fallback, [fallback]);

  return useSyncExternalStore(
    enabled ? subscribe : subscribeToNothing,
    getSnapshot,
    getServerSnapshot
  );
};
