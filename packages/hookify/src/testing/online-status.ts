import { replaceProperty } from "./replace-global";

/** Options for {@link installOnlineStatus}. */
export interface OnlineStatusOptions {
  /** Whether the browser starts online. Default is `true`. */
  online?: boolean;
}

/** Returned by {@link installOnlineStatus}. */
export interface OnlineStatusController {
  /** The current value of `navigator.onLine`. */
  readonly online: boolean;
  /**
   * How many `online` and `offline` listeners have been added to the window
   * since the fake was installed. Adding a listener that is already registered
   * for that event doesn't count. Use it to check that a component doesn't
   * subscribe at all, or doesn't subscribe again when it re-renders.
   */
  readonly listenersAdded: number;
  /**
   * How many `online` and `offline` listeners have been removed from the window
   * since the fake was installed.
   */
  readonly listenersRemoved: number;
  /**
   * How many `online` and `offline` listeners are registered on the window right
   * now, counting those added after the fake was installed. One function
   * listening to both events counts twice, and a listener added with the `once`
   * option still counts after it has run, until it is removed explicitly.
   */
  readonly listenerCount: number;
  /**
   * Sets `navigator.onLine` and, if that changes it, fires `online` or
   * `offline` on the window, as a browser does when the connection returns or
   * drops. Nothing happens if the value is the same. Wrap it in `act()` if a
   * listener updates React state.
   *
   * @param online - Whether the browser is online.
   */
  setOnline(online: boolean): void;
  /**
   * Puts back everything the fake replaced on the window and navigator. Calling
   * it more than once does nothing.
   */
  restore(): void;
}

/**
 * Takes control of `navigator.onLine`.
 *
 * jsdom always reports the browser as online and never fires `online` or
 * `offline`, so components and hooks that react to a lost connection can't be
 * tested without help. This fake starts online unless you say otherwise, lets
 * you switch it with {@link OnlineStatusController.setOnline | setOnline}, and
 * counts the listeners for both events on the window. It doesn't depend on any
 * test runner.
 *
 * It needs a `window`, so use a DOM test environment such as jsdom. Call
 * {@link OnlineStatusController.restore | restore} when the test ends, such as
 * in `afterEach`, so the fake doesn't leak into other tests.
 *
 * @param options - See {@link OnlineStatusOptions}.
 * @returns A controller to go online or offline, inspect the listeners and
 * restore the window.
 *
 * @example
 * ```tsx
 * import { act, render, screen } from "@testing-library/react";
 * import { installOnlineStatus, type OnlineStatusController } from "@altalyst/hookify/testing";
 *
 * let network: OnlineStatusController;
 * beforeEach(() => {
 *   network = installOnlineStatus();
 * });
 * afterEach(() => network.restore());
 *
 * it("warns when the connection drops", () => {
 *   render(<Editor />);
 *
 *   act(() => {
 *     network.setOnline(false);
 *   });
 *
 *   expect(screen.getByText("You're offline")).toBeInTheDocument();
 * });
 * ```
 *
 * @see {@link https://developer.mozilla.org/docs/Web/API/Navigator/onLine | Navigator.onLine on MDN}
 */
export const installOnlineStatus = (
  options: OnlineStatusOptions = {}
): OnlineStatusController => {
  if (typeof window === "undefined") {
    throw new Error(
      "installOnlineStatus needs a window. Use a DOM test environment such as jsdom."
    );
  }

  /** Whether the fake reports the browser as online. */
  let online = options.online ?? true;
  /** The listeners that are registered right now, for each event. */
  const listeners = new Map([
    ["online", new Set<EventListenerOrEventListenerObject>()],
    ["offline", new Set<EventListenerOrEventListenerObject>()],
  ]);
  /** How many listeners were added to and removed from `listeners`. */
  const counts = { added: 0, removed: 0 };

  const { addEventListener, removeEventListener } = window;

  const restorers = [
    replaceProperty(window.navigator, "onLine", { get: () => online }),
    replaceProperty(window, "addEventListener", {
      writable: true,
      value: (
        type: string,
        listener: EventListenerOrEventListenerObject,
        options?: boolean | AddEventListenerOptions
      ) => {
        const registered = listeners.get(type);
        if (registered && !registered.has(listener)) {
          registered.add(listener);
          counts.added++;
        }
        addEventListener.call(window, type, listener, options);
      },
    }),
    replaceProperty(window, "removeEventListener", {
      writable: true,
      value: (
        type: string,
        listener: EventListenerOrEventListenerObject,
        options?: boolean | EventListenerOptions
      ) => {
        if (listeners.get(type)?.delete(listener)) counts.removed++;
        removeEventListener.call(window, type, listener, options);
      },
    }),
  ];

  return {
    get online() {
      return online;
    },
    get listenersAdded() {
      return counts.added;
    },
    get listenersRemoved() {
      return counts.removed;
    },
    get listenerCount() {
      let total = 0;
      listeners.forEach((registered) => (total += registered.size));
      return total;
    },
    setOnline(next) {
      if (next === online) return;
      online = next;
      window.dispatchEvent(new Event(next ? "online" : "offline"));
    },
    restore() {
      restorers.forEach((restore) => restore());
    },
  };
};
