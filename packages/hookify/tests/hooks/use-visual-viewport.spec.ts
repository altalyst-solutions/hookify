import { act, render, renderHook } from "@testing-library/react";
import { createElement, StrictMode } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";

import { useVisualViewport } from "@/hooks";
import {
  installVisualViewport,
  type VisualViewportController,
} from "@/testing";

let visual: VisualViewportController | undefined;

/** Installs the fake for the test, and removes it after. */
const install = (options?: Parameters<typeof installVisualViewport>[0]) => {
  visual = installVisualViewport(options);
  return visual;
};

afterEach(() => {
  visual?.restore();
  visual = undefined;
});

describe("useVisualViewport", () => {
  describe("reading the viewport", () => {
    it("returns the current visual viewport", () => {
      install({ width: 390, height: 664, offsetTop: 5, scale: 1.5 });

      const { result } = renderHook(() => useVisualViewport());

      expect(result.current).toEqual({
        width: 390,
        height: 664,
        offsetLeft: 0,
        offsetTop: 5,
        scale: 1.5,
      });
    });

    it("updates when the viewport resizes", () => {
      const fake = install({ height: 800 });
      const { result } = renderHook(() => useVisualViewport());

      act(() => fake.setViewport({ height: 400 }));

      expect(result.current.height).toBe(400);
    });

    it("updates when the viewport scrolls", () => {
      const fake = install();
      const { result } = renderHook(() => useVisualViewport());

      act(() => fake.setViewport({ offsetTop: 90, offsetLeft: 3 }));

      expect(result.current.offsetTop).toBe(90);
      expect(result.current.offsetLeft).toBe(3);
    });

    it("keeps the same object while nothing changes", () => {
      const fake = install();
      const { result, rerender } = renderHook(() => useVisualViewport());
      const first = result.current;

      rerender();
      act(() => fake.setViewport({ height: 768 }));

      expect(result.current).toBe(first);
    });

    it("renders once per change", () => {
      const fake = install();
      let renders = 0;
      renderHook(() => {
        renders++;
        return useVisualViewport();
      });
      const initial = renders;

      act(() => fake.setViewport({ height: 500 }));

      expect(renders).toBe(initial + 1);
    });
  });

  describe("without visualViewport", () => {
    it("returns a zero size, unscrolled and unzoomed", () => {
      const { result } = renderHook(() => useVisualViewport());

      expect(result.current).toEqual({
        width: 0,
        height: 0,
        offsetLeft: 0,
        offsetTop: 0,
        scale: 1,
      });
    });

    it("returns the default size", () => {
      const { result } = renderHook(() =>
        useVisualViewport({ defaultSize: { width: 360, height: 640 } })
      );

      expect(result.current).toEqual({
        width: 360,
        height: 640,
        offsetLeft: 0,
        offsetTop: 0,
        scale: 1,
      });
    });

    it("keeps the same fallback object across renders", () => {
      const { result, rerender } = renderHook(() =>
        useVisualViewport({ defaultSize: { width: 1, height: 2 } })
      );
      const first = result.current;

      rerender();

      expect(result.current).toBe(first);
    });
  });

  describe("enabled", () => {
    it("returns the default size and listens for nothing while disabled", () => {
      const fake = install({ width: 390, height: 664 });
      const { result } = renderHook(() =>
        useVisualViewport({
          enabled: false,
          defaultSize: { width: 10, height: 20 },
        })
      );

      act(() => fake.setViewport({ height: 100 }));

      expect(result.current.height).toBe(20);
      expect(fake.listenersAdded).toBe(0);
    });

    it("starts tracking when enabled and stops when disabled again", () => {
      const fake = install({ height: 600 });
      const { result, rerender } = renderHook(
        ({ enabled }) => useVisualViewport({ enabled }),
        { initialProps: { enabled: false } }
      );
      expect(result.current.height).toBe(0);

      rerender({ enabled: true });
      expect(result.current.height).toBe(600);
      expect(fake.listenerCount).toBe(2);

      act(() => fake.setViewport({ height: 300 }));
      expect(result.current.height).toBe(300);

      rerender({ enabled: false });
      expect(fake.listenerCount).toBe(0);
      expect(result.current.height).toBe(0);
    });
  });

  describe("subscriptions", () => {
    it("does not subscribe again when it re-renders", () => {
      const fake = install();
      const { rerender } = renderHook(() => useVisualViewport());
      const added = fake.listenersAdded;

      rerender();
      rerender();

      expect(fake.listenersAdded).toBe(added);
    });

    it("removes its listeners on unmount", () => {
      const fake = install();
      const { unmount } = renderHook(() => useVisualViewport());
      expect(fake.listenerCount).toBe(2);

      unmount();

      expect(fake.listenerCount).toBe(0);
      expect(fake.listenersRemoved).toBe(fake.listenersAdded);
    });
  });

  describe("rendering", () => {
    it("renders the default size on the server", () => {
      const Demo = () => {
        const { width, height } = useVisualViewport({
          defaultSize: { width: 360, height: 640 },
        });
        return createElement("p", null, `${width}x${height}`);
      };

      expect(renderToString(createElement(Demo))).toContain("360x640");
    });

    it("hydrates server markup without a mismatch and then shows the real size", () => {
      install({ width: 390, height: 664 });
      const Demo = () => {
        const { width, height } = useVisualViewport({
          defaultSize: { width: 360, height: 640 },
        });
        return createElement("p", null, `${width}x${height}`);
      };
      const container = document.createElement("div");
      container.innerHTML = renderToString(createElement(Demo));
      const errors: unknown[] = [];

      act(() => {
        hydrateRoot(container, createElement(Demo), {
          onRecoverableError: (error) => errors.push(error),
        });
      });

      expect(errors).toEqual([]);
      expect(container.textContent).toBe("390x664");
    });

    it("works inside a component tree", () => {
      const fake = install({ height: 800 });
      const Demo = () =>
        createElement("p", null, `h:${useVisualViewport().height}`);
      const { container } = render(createElement(Demo));
      expect(container.textContent).toBe("h:800");

      act(() => fake.setViewport({ height: 420 }));

      expect(container.textContent).toBe("h:420");
    });
  });

  describe("StrictMode", () => {
    it("tracks the viewport and leaves a single set of listeners", () => {
      const fake = install({ height: 800 });
      const { result, unmount } = renderHook(() => useVisualViewport(), {
        wrapper: StrictMode,
      });
      expect(fake.listenerCount).toBe(2);

      act(() => fake.setViewport({ height: 350 }));
      expect(result.current.height).toBe(350);

      unmount();
      expect(fake.listenerCount).toBe(0);
    });
  });
});
