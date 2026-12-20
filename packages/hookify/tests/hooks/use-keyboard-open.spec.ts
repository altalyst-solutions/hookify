import { act, render, renderHook } from "@testing-library/react";
import { createElement, StrictMode } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useKeyboardOpen } from "@/hooks";
import {
  installVisualViewport,
  type VisualViewportController,
} from "@/testing";

/** The window height every test starts with. */
const WINDOW_HEIGHT = 800;

let visual: VisualViewportController | undefined;

/** Installs the fake, with a visible area as tall as the window by default. */
const install = (options?: Parameters<typeof installVisualViewport>[0]) => {
  visual = installVisualViewport({ height: WINDOW_HEIGHT, ...options });
  return visual;
};

beforeEach(() => {
  vi.stubGlobal("innerHeight", WINDOW_HEIGHT);
});

afterEach(() => {
  visual?.restore();
  visual = undefined;
  vi.unstubAllGlobals();
});

describe("useKeyboardOpen", () => {
  describe("detecting the keyboard", () => {
    it("is false while the visible area is as tall as the window", () => {
      install();

      const { result } = renderHook(() => useKeyboardOpen());

      expect(result.current).toBe(false);
    });

    it("is true when the visible area is much shorter than the window", () => {
      install({ height: 450 });

      const { result } = renderHook(() => useKeyboardOpen());

      expect(result.current).toBe(true);
    });

    it("follows the keyboard opening and closing", () => {
      const fake = install();
      const { result } = renderHook(() => useKeyboardOpen());

      act(() => fake.setViewport({ height: 450 }));
      expect(result.current).toBe(true);

      act(() => fake.setViewport({ height: WINDOW_HEIGHT }));
      expect(result.current).toBe(false);
    });

    it("ignores a small difference such as a collapsing toolbar", () => {
      install({ height: WINDOW_HEIGHT - 60 });

      const { result } = renderHook(() => useKeyboardOpen());

      expect(result.current).toBe(false);
    });

    it("does not count pinch-zoom as a keyboard", () => {
      // At 2x zoom the visible area is half as tall, and still no keyboard.
      install({ height: WINDOW_HEIGHT / 2, scale: 2 });

      const { result } = renderHook(() => useKeyboardOpen());

      expect(result.current).toBe(false);
    });

    it("still detects a keyboard while zoomed", () => {
      install({ height: 200, scale: 2 });

      const { result } = renderHook(() => useKeyboardOpen());

      expect(result.current).toBe(true);
    });

    it("re-reads when the window resizes", () => {
      install({ height: 450 });
      const { result } = renderHook(() => useKeyboardOpen());
      expect(result.current).toBe(true);

      // The window shrinks to the visible area, as when a browser resizes the
      // layout for the keyboard.
      vi.stubGlobal("innerHeight", 450);
      act(() => {
        window.dispatchEvent(new Event("resize"));
      });

      expect(result.current).toBe(false);
    });

    it("renders once per change", () => {
      const fake = install();
      let renders = 0;
      renderHook(() => {
        renders++;
        return useKeyboardOpen();
      });
      const initial = renders;

      act(() => fake.setViewport({ height: 700 }));
      expect(renders).toBe(initial);

      act(() => fake.setViewport({ height: 400 }));
      expect(renders).toBe(initial + 1);
    });
  });

  describe("without visualViewport", () => {
    it("returns false", () => {
      const { result } = renderHook(() => useKeyboardOpen());

      expect(result.current).toBe(false);
    });
  });

  describe("threshold", () => {
    it("uses the given threshold", () => {
      install({ height: 650 });

      const { result, rerender } = renderHook(
        ({ threshold }) => useKeyboardOpen({ threshold }),
        { initialProps: { threshold: 200 } }
      );
      expect(result.current).toBe(false);

      rerender({ threshold: 100 });
      expect(result.current).toBe(true);
    });

    it("does not count a difference equal to the threshold", () => {
      install({ height: WINDOW_HEIGHT - 120 });

      const { result } = renderHook(() => useKeyboardOpen());

      expect(result.current).toBe(false);
    });
  });

  describe("enabled", () => {
    it("is false and listens for nothing while disabled", () => {
      const fake = install({ height: 400 });

      const { result } = renderHook(() => useKeyboardOpen({ enabled: false }));

      expect(result.current).toBe(false);
      expect(fake.listenersAdded).toBe(0);
    });

    it("starts tracking when enabled and stops when disabled again", () => {
      const fake = install({ height: 400 });
      const { result, rerender } = renderHook(
        ({ enabled }) => useKeyboardOpen({ enabled }),
        { initialProps: { enabled: false } }
      );
      expect(result.current).toBe(false);

      rerender({ enabled: true });
      expect(result.current).toBe(true);
      expect(fake.listenerCount).toBe(1);

      rerender({ enabled: false });
      expect(result.current).toBe(false);
      expect(fake.listenerCount).toBe(0);
    });
  });

  describe("subscriptions", () => {
    it("does not subscribe again when it re-renders", () => {
      const fake = install();
      const { rerender } = renderHook(() => useKeyboardOpen());
      const added = fake.listenersAdded;

      rerender();
      rerender();

      expect(fake.listenersAdded).toBe(added);
    });

    it("removes its listeners on unmount", () => {
      const fake = install();
      const removeSpy = vi.spyOn(window, "removeEventListener");
      const { unmount } = renderHook(() => useKeyboardOpen());
      expect(fake.listenerCount).toBe(1);

      unmount();

      expect(fake.listenerCount).toBe(0);
      expect(removeSpy).toHaveBeenCalledWith("resize", expect.any(Function));
    });
  });

  describe("rendering", () => {
    it("renders false on the server", () => {
      const Demo = () => createElement("p", null, `open:${useKeyboardOpen()}`);

      expect(renderToString(createElement(Demo))).toContain("open:false");
    });

    it("hydrates server markup without a mismatch and then shows the real value", () => {
      install({ height: 400 });
      const Demo = () => createElement("p", null, `open:${useKeyboardOpen()}`);
      const container = document.createElement("div");
      container.innerHTML = renderToString(createElement(Demo));
      const errors: unknown[] = [];

      act(() => {
        hydrateRoot(container, createElement(Demo), {
          onRecoverableError: (error) => errors.push(error),
        });
      });

      expect(errors).toEqual([]);
      expect(container.textContent).toBe("open:true");
    });

    it("works inside a component tree", () => {
      const fake = install();
      const Demo = () => createElement("p", null, `open:${useKeyboardOpen()}`);
      const { container } = render(createElement(Demo));
      expect(container.textContent).toBe("open:false");

      act(() => fake.setViewport({ height: 300 }));

      expect(container.textContent).toBe("open:true");
    });
  });

  describe("StrictMode", () => {
    it("tracks the keyboard and leaves a single set of listeners", () => {
      const fake = install();
      const { result, unmount } = renderHook(() => useKeyboardOpen(), {
        wrapper: StrictMode,
      });
      expect(fake.listenerCount).toBe(1);

      act(() => fake.setViewport({ height: 300 }));
      expect(result.current).toBe(true);

      unmount();
      expect(fake.listenerCount).toBe(0);
    });
  });
});
