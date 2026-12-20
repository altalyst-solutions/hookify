import { act, render, renderHook } from "@testing-library/react";
import { createElement, StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useOverflows } from "@/hooks";
import {
  installResizeObserver,
  type ResizeObserverController,
} from "@/testing";

let observers: ResizeObserverController;

beforeEach(() => {
  observers = installResizeObserver();
});

afterEach(() => {
  // Unstub first: it puts back the value recorded when a global was stubbed,
  // which is the fake, so restoring the fake afterwards removes it for good.
  vi.unstubAllGlobals();
  observers.restore();
});

interface Metrics {
  scrollHeight?: number;
  clientHeight?: number;
  scrollWidth?: number;
  clientWidth?: number;
}

/** Creates an element whose content and box sizes can be changed, as jsdom has no layout. */
const createElementWithMetrics = (initial: Metrics = {}) => {
  const element = document.createElement("div");
  const metrics = {
    scrollHeight: 0,
    clientHeight: 0,
    scrollWidth: 0,
    clientWidth: 0,
    ...initial,
  };
  (Object.keys(metrics) as (keyof Metrics)[]).forEach((key) =>
    Object.defineProperty(element, key, {
      configurable: true,
      get: () => metrics[key],
    })
  );
  return {
    element,
    set: (next: Metrics) => Object.assign(metrics, next),
  };
};

/** Delivers a resize to the element inside `act()`. */
const resize = (element: Element) => act(() => void observers.trigger(element));

describe("useOverflows", () => {
  describe("measuring", () => {
    it("is false until the element is attached", () => {
      const { result } = renderHook(() => useOverflows<HTMLDivElement>());

      expect(result.current.overflows).toBe(false);
    });

    it("measures when the element is attached", () => {
      const { element } = createElementWithMetrics({
        scrollHeight: 200,
        clientHeight: 100,
      });
      const { result } = renderHook(() => useOverflows<HTMLDivElement>());

      act(() => result.current.ref(element));

      expect(result.current.overflows).toBe(true);
    });

    it("is false when the content fits", () => {
      const { element } = createElementWithMetrics({
        scrollHeight: 100,
        clientHeight: 100,
      });
      const { result } = renderHook(() => useOverflows<HTMLDivElement>());

      act(() => result.current.ref(element));

      expect(result.current.overflows).toBe(false);
    });

    it("ignores a difference of one pixel from rounding", () => {
      const { element } = createElementWithMetrics({
        scrollHeight: 101,
        clientHeight: 100,
      });
      const { result } = renderHook(() => useOverflows<HTMLDivElement>());

      act(() => result.current.ref(element));
      expect(result.current.overflows).toBe(false);
    });

    it("measures again when the element is resized", () => {
      const box = createElementWithMetrics({
        scrollHeight: 200,
        clientHeight: 100,
      });
      const { result } = renderHook(() => useOverflows<HTMLDivElement>());
      act(() => result.current.ref(box.element));
      expect(result.current.overflows).toBe(true);

      box.set({ clientHeight: 300 });
      resize(box.element);
      expect(result.current.overflows).toBe(false);

      box.set({ clientHeight: 50 });
      resize(box.element);
      expect(result.current.overflows).toBe(true);
    });

    it("measures again when the content changes without a resize", async () => {
      const box = createElementWithMetrics({
        scrollHeight: 100,
        clientHeight: 100,
      });
      const { result } = renderHook(() => useOverflows<HTMLDivElement>());
      act(() => result.current.ref(box.element));
      expect(result.current.overflows).toBe(false);

      box.set({ scrollHeight: 400 });
      await act(async () => {
        box.element.append(document.createElement("p"));
      });
      expect(result.current.overflows).toBe(true);

      box.set({ scrollHeight: 100 });
      await act(async () => {
        box.element.textContent = "short";
      });
      expect(result.current.overflows).toBe(false);
    });

    it("measures again when text inside a descendant is edited", async () => {
      const box = createElementWithMetrics({
        scrollHeight: 100,
        clientHeight: 100,
      });
      const text = document.createTextNode("a");
      const inner = document.createElement("span");
      inner.append(text);
      box.element.append(inner);
      const { result } = renderHook(() => useOverflows<HTMLDivElement>());
      act(() => result.current.ref(box.element));

      box.set({ scrollHeight: 300 });
      await act(async () => {
        text.data = "a much longer text";
      });

      expect(result.current.overflows).toBe(true);
    });

    it("resets to false when the element is removed", () => {
      const { element } = createElementWithMetrics({
        scrollHeight: 200,
        clientHeight: 100,
      });
      const { result } = renderHook(() => useOverflows<HTMLDivElement>());
      act(() => result.current.ref(element));
      expect(result.current.overflows).toBe(true);

      act(() => result.current.ref(null));

      expect(result.current.overflows).toBe(false);
    });
  });

  describe("axis", () => {
    const wide = { scrollWidth: 500, clientWidth: 100 };
    const tall = { scrollHeight: 500, clientHeight: 100 };

    it.each([
      ["vertical", wide, false],
      ["vertical", tall, true],
      ["horizontal", wide, true],
      ["horizontal", tall, false],
      ["both", wide, true],
      ["both", tall, true],
      ["both", {}, false],
    ] as const)("with %s and %j it returns %s", (axis, metrics, expected) => {
      const { element } = createElementWithMetrics(metrics);
      const { result } = renderHook(() =>
        useOverflows<HTMLDivElement>({ axis })
      );

      act(() => result.current.ref(element));

      expect(result.current.overflows).toBe(expected);
    });

    it("measures again when the axis changes", () => {
      const { element } = createElementWithMetrics(wide);
      const { result, rerender } = renderHook(
        ({ axis }) => useOverflows<HTMLDivElement>({ axis }),
        { initialProps: { axis: "vertical" as "vertical" | "horizontal" } }
      );
      act(() => result.current.ref(element));
      expect(result.current.overflows).toBe(false);

      rerender({ axis: "horizontal" });

      expect(result.current.overflows).toBe(true);
    });
  });

  describe("enabled", () => {
    it("observes nothing and reports false while disabled from the start", () => {
      const { element } = createElementWithMetrics({
        scrollHeight: 200,
        clientHeight: 100,
      });
      const { result } = renderHook(() =>
        useOverflows<HTMLDivElement>({ enabled: false })
      );

      act(() => result.current.ref(element));

      expect(result.current.overflows).toBe(false);
      expect(observers.instances).toHaveLength(0);
    });

    it("keeps the last answer and disconnects when disabled", () => {
      const box = createElementWithMetrics({
        scrollHeight: 200,
        clientHeight: 100,
      });
      const { result, rerender } = renderHook(
        ({ enabled }) => useOverflows<HTMLDivElement>({ enabled }),
        { initialProps: { enabled: true } }
      );
      act(() => result.current.ref(box.element));
      expect(result.current.overflows).toBe(true);

      rerender({ enabled: false });
      expect(observers.active).toHaveLength(0);

      // Open to its full height, the content now fits, but the answer stays.
      box.set({ clientHeight: 200 });
      expect(result.current.overflows).toBe(true);
    });

    it("measures again when it is enabled again", () => {
      const box = createElementWithMetrics({
        scrollHeight: 200,
        clientHeight: 100,
      });
      const { result, rerender } = renderHook(
        ({ enabled }) => useOverflows<HTMLDivElement>({ enabled }),
        { initialProps: { enabled: true } }
      );
      act(() => result.current.ref(box.element));
      rerender({ enabled: false });

      box.set({ clientHeight: 400 });
      rerender({ enabled: true });

      expect(result.current.overflows).toBe(false);
      expect(observers.active).toHaveLength(1);
    });
  });

  describe("target", () => {
    it("measures an element passed as the target", () => {
      const { element } = createElementWithMetrics({
        scrollHeight: 200,
        clientHeight: 100,
      });
      const { result } = renderHook(() =>
        useOverflows<HTMLDivElement>({ target: element })
      );

      expect(result.current.overflows).toBe(true);
    });

    it("measures the element of a ref passed as the target", () => {
      const { element } = createElementWithMetrics({
        scrollHeight: 200,
        clientHeight: 100,
      });
      const target = { current: element };
      const { result } = renderHook(() =>
        useOverflows<HTMLDivElement>({ target })
      );

      expect(result.current.overflows).toBe(true);
    });

    it("measures nothing for a null target or an empty ref", () => {
      const { result, rerender } = renderHook(
        ({ target }) => useOverflows<HTMLDivElement>({ target }),
        {
          initialProps: {
            target: null as HTMLDivElement | { current: null } | null,
          },
        }
      );
      expect(result.current.overflows).toBe(false);

      rerender({ target: { current: null } });
      expect(result.current.overflows).toBe(false);
      expect(observers.instances).toHaveLength(0);
    });

    it("ignores the returned ref while a target is set", () => {
      const a = createElementWithMetrics({
        scrollHeight: 200,
        clientHeight: 100,
      });
      const b = createElementWithMetrics();
      const { result } = renderHook(() =>
        useOverflows<HTMLDivElement>({ target: a.element })
      );

      act(() => result.current.ref(b.element));

      expect(result.current.overflows).toBe(true);
      expect(observers.active).toHaveLength(1);
    });
  });

  describe("cleanup", () => {
    it("disconnects both observers on unmount", () => {
      const { element } = createElementWithMetrics();
      const disconnect = vi.spyOn(MutationObserver.prototype, "disconnect");
      const { result, unmount } = renderHook(() =>
        useOverflows<HTMLDivElement>()
      );
      act(() => result.current.ref(element));
      expect(observers.active).toHaveLength(1);

      unmount();

      expect(observers.active).toHaveLength(0);
      expect(disconnect).toHaveBeenCalled();
      disconnect.mockRestore();
    });

    it("does not update after unmount", async () => {
      const box = createElementWithMetrics({
        scrollHeight: 100,
        clientHeight: 100,
      });
      const { result, unmount } = renderHook(() =>
        useOverflows<HTMLDivElement>()
      );
      act(() => result.current.ref(box.element));
      unmount();

      box.set({ scrollHeight: 500 });
      await act(async () => {
        box.element.append(document.createElement("p"));
      });

      expect(result.current.overflows).toBe(false);
    });

    it("returns a ref with a stable identity", () => {
      const { result, rerender } = renderHook(() =>
        useOverflows<HTMLDivElement>()
      );
      const first = result.current.ref;

      rerender();

      expect(result.current.ref).toBe(first);
    });
  });

  describe("without ResizeObserver or MutationObserver", () => {
    it("still measures once when the element is attached", () => {
      vi.stubGlobal("ResizeObserver", undefined);
      vi.stubGlobal("MutationObserver", undefined);
      const { element } = createElementWithMetrics({
        scrollHeight: 200,
        clientHeight: 100,
      });
      const { result } = renderHook(() => useOverflows<HTMLDivElement>());

      act(() => result.current.ref(element));

      expect(result.current.overflows).toBe(true);
    });
  });

  describe("rendering", () => {
    it("works with a ref attached by React", () => {
      const Demo = () => {
        const { ref, overflows } = useOverflows<HTMLDivElement>();
        return createElement(
          "div",
          { ref, "data-testid": "box", "data-overflows": String(overflows) },
          "text"
        );
      };
      const { getByTestId } = render(createElement(Demo));

      expect(getByTestId("box").dataset.overflows).toBe("false");
    });

    it("renders false on the server", () => {
      const Demo = () => {
        const { ref, overflows } = useOverflows<HTMLDivElement>();
        return createElement("div", { ref }, `overflows:${overflows}`);
      };

      expect(renderToString(createElement(Demo))).toContain("overflows:false");
      expect(observers.instances).toHaveLength(0);
    });
  });

  describe("StrictMode", () => {
    it("measures once and leaves a single live observer", () => {
      const box = createElementWithMetrics({
        scrollHeight: 200,
        clientHeight: 100,
      });
      const { result, unmount } = renderHook(
        () => useOverflows<HTMLDivElement>(),
        { wrapper: StrictMode }
      );
      act(() => result.current.ref(box.element));

      expect(result.current.overflows).toBe(true);
      expect(observers.active).toHaveLength(1);

      box.set({ clientHeight: 400 });
      resize(box.element);
      expect(result.current.overflows).toBe(false);

      unmount();
      expect(observers.active).toHaveLength(0);
    });
  });
});
