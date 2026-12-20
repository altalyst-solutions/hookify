import { replaceProperty } from "./replace-global";

/** The values of a fake `VisualViewport`. */
export interface VisualViewportValues {
  /** Width of the visible area in CSS pixels. */
  width: number;
  /** Height of the visible area in CSS pixels. */
  height: number;
  /** Distance from the left edge of the layout viewport to the visible area. */
  offsetLeft: number;
  /** Distance from the top edge of the layout viewport to the visible area. */
  offsetTop: number;
  /** The pinch-zoom factor. */
  scale: number;
}

/** Options for {@link installVisualViewport}. Every value is optional. */
export type VisualViewportOptions = Partial<VisualViewportValues>;

/**
 * The fake `window.visualViewport` installed by {@link installVisualViewport}.
 * It is an `EventTarget` that fires `resize` and `scroll`.
 */
export interface FakeVisualViewport extends EventTarget, VisualViewportValues {}

/** Returned by {@link installVisualViewport}. */
export interface VisualViewportController {
  /** The fake object that `window.visualViewport` returns. */
  readonly viewport: FakeVisualViewport;
  /**
   * How many `resize` and `scroll` listeners have been added to the viewport
   * since the fake was installed. Adding a listener that is already registered
   * doesn't count. Use it to check that a component doesn't subscribe at all,
   * or doesn't subscribe again when it re-renders.
   */
  readonly listenersAdded: number;
  /**
   * How many `resize` and `scroll` listeners have been removed from the
   * viewport since the fake was installed.
   */
  readonly listenersRemoved: number;
  /**
   * How many `resize` and `scroll` listeners are registered on the viewport
   * right now. Adding the same listener twice for one event counts once.
   */
  readonly listenerCount: number;
  /**
   * Changes the viewport and fires the events a browser would: `resize` if the
   * width, height or scale changed, and `scroll` if an offset changed. Nothing
   * fires if no value changes. Wrap it in `act()` if a listener updates React
   * state.
   *
   * @param values - The values to change. Others keep their current value.
   */
  setViewport(values: Partial<VisualViewportValues>): void;
  /**
   * Puts back the `visualViewport` that was there before the fake was
   * installed, or removes it if there was none. Calling it more than once does
   * nothing.
   */
  restore(): void;
}

/** The event types the fake counts. */
const COUNTED_TYPES = new Set(["resize", "scroll"]);

/**
 * Takes control of `window.visualViewport`.
 *
 * jsdom has no `visualViewport`, so components and hooks that follow the
 * visible area can't be tested without help. This fake starts from the values
 * you give it (a 1024 by 768 viewport at scale 1 by default), lets you change
 * them with {@link VisualViewportController.setViewport | setViewport}, which
 * fires `resize` and `scroll` like a browser, and counts the listeners so a
 * test can check that a component subscribes and cleans up. It doesn't depend
 * on any test runner.
 *
 * It needs a `window`, so use a DOM test environment such as jsdom. Call
 * {@link VisualViewportController.restore | restore} when the test ends, such
 * as in `afterEach`, so the fake doesn't leak into other tests. Events fire
 * synchronously, so wrap `setViewport` in `act()` from your testing library
 * when a listener updates React state.
 *
 * @param options - See {@link VisualViewportOptions}.
 * @returns A controller to change the viewport, inspect the listeners and
 * restore `window`.
 *
 * @example
 * ```tsx
 * import { act, render, screen } from "@testing-library/react";
 * import { installVisualViewport, type VisualViewportController } from "@altalyst/hookify/testing";
 *
 * let visual: VisualViewportController;
 * beforeEach(() => {
 *   visual = installVisualViewport({ height: 800 });
 * });
 * afterEach(() => visual.restore());
 *
 * it("shrinks the sheet when the keyboard opens", () => {
 *   render(<Sheet />);
 *
 *   act(() => {
 *     visual.setViewport({ height: 400 });
 *   });
 *
 *   expect(screen.getByTestId("sheet")).toHaveStyle({ height: "400px" });
 * });
 * ```
 *
 * @see {@link https://developer.mozilla.org/docs/Web/API/VisualViewport | VisualViewport on MDN}
 */
export const installVisualViewport = (
  options: VisualViewportOptions = {}
): VisualViewportController => {
  if (typeof window === "undefined") {
    throw new Error(
      "installVisualViewport needs a window. Use a DOM test environment such as jsdom."
    );
  }

  /** The values the fake reports. */
  const values: VisualViewportValues = {
    width: options.width ?? 1024,
    height: options.height ?? 768,
    offsetLeft: options.offsetLeft ?? 0,
    offsetTop: options.offsetTop ?? 0,
    scale: options.scale ?? 1,
  };
  /** The counted listeners that are registered right now, by event type. */
  const listeners = new Map<string, Set<EventListenerOrEventListenerObject>>();
  /** How many listeners were added to and removed from `listeners`. */
  const counts = { added: 0, removed: 0 };

  const target = new EventTarget();

  const viewport = Object.defineProperties(
    Object.create(target) as FakeVisualViewport,
    {
      width: { get: () => values.width },
      height: { get: () => values.height },
      offsetLeft: { get: () => values.offsetLeft },
      offsetTop: { get: () => values.offsetTop },
      scale: { get: () => values.scale },
      addEventListener: {
        value: (
          type: string,
          listener: EventListenerOrEventListenerObject | null,
          options?: boolean | AddEventListenerOptions
        ) => {
          if (listener && COUNTED_TYPES.has(type)) {
            const set = listeners.get(type) ?? new Set();
            if (!set.has(listener)) {
              set.add(listener);
              listeners.set(type, set);
              counts.added++;
            }
          }
          target.addEventListener(type, listener, options);
        },
      },
      removeEventListener: {
        value: (
          type: string,
          listener: EventListenerOrEventListenerObject | null,
          options?: boolean | EventListenerOptions
        ) => {
          if (listener && listeners.get(type)?.delete(listener)) {
            counts.removed++;
          }
          target.removeEventListener(type, listener, options);
        },
      },
      dispatchEvent: {
        value: (event: Event) => target.dispatchEvent(event),
      },
    }
  );

  const restore = replaceProperty(window, "visualViewport", {
    get: () => viewport,
  });

  return {
    viewport,
    get listenersAdded() {
      return counts.added;
    },
    get listenersRemoved() {
      return counts.removed;
    },
    get listenerCount() {
      let total = 0;
      listeners.forEach((set) => (total += set.size));
      return total;
    },
    setViewport(next) {
      const resized =
        (next.width !== undefined && next.width !== values.width) ||
        (next.height !== undefined && next.height !== values.height) ||
        (next.scale !== undefined && next.scale !== values.scale);
      const scrolled =
        (next.offsetLeft !== undefined &&
          next.offsetLeft !== values.offsetLeft) ||
        (next.offsetTop !== undefined && next.offsetTop !== values.offsetTop);

      (Object.keys(next) as (keyof VisualViewportValues)[]).forEach((key) => {
        if (next[key] !== undefined) values[key] = next[key];
      });
      if (resized) target.dispatchEvent(new Event("resize"));
      if (scrolled) target.dispatchEvent(new Event("scroll"));
    },
    restore,
  };
};
