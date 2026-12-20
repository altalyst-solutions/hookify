import { act, render, renderHook } from "@testing-library/react";
import { createElement, StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useFocusWithin } from "@/hooks";

/** A container with two inputs and a separate input outside it, in the document. */
const setup = () => {
  const container = document.createElement("div");
  const first = document.createElement("input");
  const second = document.createElement("input");
  const outside = document.createElement("input");
  container.append(first, second);
  document.body.append(container, outside);
  return { container, first, second, outside };
};

afterEach(() => {
  document.body.innerHTML = "";
});

describe("useFocusWithin", () => {
  it("is false until focus enters the element", () => {
    const { container } = setup();
    const { result } = renderHook(() => useFocusWithin<HTMLDivElement>());
    act(() => result.current.ref(container));

    expect(result.current.focused).toBe(false);
  });

  it("becomes true when a descendant receives focus", () => {
    const { container, first } = setup();
    const { result } = renderHook(() => useFocusWithin<HTMLDivElement>());
    act(() => result.current.ref(container));

    act(() => first.focus());

    expect(result.current.focused).toBe(true);
  });

  it("stays true while focus moves between descendants", () => {
    const { container, first, second } = setup();
    const onFocusChange = vi.fn();
    const { result } = renderHook(() =>
      useFocusWithin<HTMLDivElement>({ onFocusChange })
    );
    act(() => result.current.ref(container));

    act(() => first.focus());
    act(() => second.focus());

    expect(result.current.focused).toBe(true);
    expect(onFocusChange).toHaveBeenCalledTimes(1);
    expect(onFocusChange).toHaveBeenCalledWith(true);
  });

  it("becomes false when focus moves outside the element", () => {
    const { container, first, outside } = setup();
    const onFocusChange = vi.fn();
    const { result } = renderHook(() =>
      useFocusWithin<HTMLDivElement>({ onFocusChange })
    );
    act(() => result.current.ref(container));

    act(() => first.focus());
    act(() => outside.focus());

    expect(result.current.focused).toBe(false);
    expect(onFocusChange).toHaveBeenLastCalledWith(false);
    expect(onFocusChange).toHaveBeenCalledTimes(2);
  });

  it("becomes false when focus leaves the page", () => {
    const { container, first } = setup();
    const { result } = renderHook(() => useFocusWithin<HTMLDivElement>());
    act(() => result.current.ref(container));

    act(() => first.focus());
    act(() => first.blur());

    expect(result.current.focused).toBe(false);
  });

  it("is true when focus is already inside as the element is attached", () => {
    const { container, first } = setup();
    first.focus();
    const onFocusChange = vi.fn();
    const { result } = renderHook(() =>
      useFocusWithin<HTMLDivElement>({ onFocusChange })
    );

    act(() => result.current.ref(container));

    expect(result.current.focused).toBe(true);
    expect(onFocusChange).toHaveBeenCalledWith(true);
  });

  it("resets to false when the element is detached while focused", () => {
    const { container, first } = setup();
    const { result } = renderHook(() => useFocusWithin<HTMLDivElement>());
    act(() => result.current.ref(container));
    act(() => first.focus());

    act(() => result.current.ref(null));

    expect(result.current.focused).toBe(false);
  });

  it("moves tracking to a new element", () => {
    const a = setup();
    const b = setup();
    const { result } = renderHook(() => useFocusWithin<HTMLDivElement>());
    act(() => result.current.ref(a.container));
    act(() => result.current.ref(b.container));

    act(() => a.first.focus());
    expect(result.current.focused).toBe(false);

    act(() => b.first.focus());
    expect(result.current.focused).toBe(true);
  });

  describe("target", () => {
    it("watches an element passed as the target", () => {
      const { container, first, outside } = setup();
      const { result } = renderHook(() =>
        useFocusWithin<HTMLDivElement>({ target: container })
      );

      act(() => first.focus());
      expect(result.current.focused).toBe(true);

      act(() => outside.focus());
      expect(result.current.focused).toBe(false);
    });

    it("watches the element of a ref passed as the target", () => {
      const { container, first } = setup();
      const target = { current: container };
      const { result } = renderHook(() =>
        useFocusWithin<HTMLDivElement>({ target })
      );

      act(() => first.focus());

      expect(result.current.focused).toBe(true);
    });

    it("watches nothing for a null target or an empty ref", () => {
      const { first } = setup();
      const { result, rerender } = renderHook(
        ({ target }) => useFocusWithin<HTMLDivElement>({ target }),
        {
          initialProps: {
            target: null as HTMLDivElement | { current: null } | null,
          },
        }
      );

      act(() => first.focus());
      expect(result.current.focused).toBe(false);

      rerender({ target: { current: null } });
      expect(result.current.focused).toBe(false);
    });

    it("ignores the returned ref while a target is set", () => {
      const a = setup();
      const b = setup();
      const { result } = renderHook(() =>
        useFocusWithin<HTMLDivElement>({ target: a.container })
      );
      act(() => result.current.ref(b.container));

      act(() => b.first.focus());
      expect(result.current.focused).toBe(false);

      act(() => a.first.focus());
      expect(result.current.focused).toBe(true);
    });
  });

  describe("enabled", () => {
    it("tracks nothing while disabled", () => {
      const { container, first } = setup();
      const addSpy = vi.spyOn(container, "addEventListener");
      const { result } = renderHook(() =>
        useFocusWithin<HTMLDivElement>({ enabled: false })
      );
      act(() => result.current.ref(container));

      act(() => first.focus());

      expect(result.current.focused).toBe(false);
      expect(addSpy).not.toHaveBeenCalled();
    });

    it("clears focused when disabled and tracks again when re-enabled", () => {
      const { container, first, second } = setup();
      const { result, rerender } = renderHook(
        ({ enabled }) => useFocusWithin<HTMLDivElement>({ enabled }),
        { initialProps: { enabled: true } }
      );
      act(() => result.current.ref(container));
      act(() => first.focus());
      expect(result.current.focused).toBe(true);

      rerender({ enabled: false });
      expect(result.current.focused).toBe(false);

      rerender({ enabled: true });
      expect(result.current.focused).toBe(true);

      act(() => second.focus());
      expect(result.current.focused).toBe(true);
    });
  });

  describe("onFocusChange", () => {
    it("calls the latest callback without re-subscribing", () => {
      const { container, first, outside } = setup();
      const addSpy = vi.spyOn(container, "addEventListener");
      const one = vi.fn();
      const two = vi.fn();
      const { result, rerender } = renderHook(
        ({ cb }) => useFocusWithin<HTMLDivElement>({ onFocusChange: cb }),
        { initialProps: { cb: one } }
      );
      act(() => result.current.ref(container));
      const subscriptions = addSpy.mock.calls.length;

      rerender({ cb: two });
      act(() => first.focus());
      act(() => outside.focus());

      expect(one).not.toHaveBeenCalled();
      expect(two).toHaveBeenCalledTimes(2);
      expect(addSpy).toHaveBeenCalledTimes(subscriptions);
    });
  });

  describe("cleanup", () => {
    it("removes its listeners and stops calling back on unmount", () => {
      const { container, first } = setup();
      const removeSpy = vi.spyOn(container, "removeEventListener");
      const onFocusChange = vi.fn();
      const { result, unmount } = renderHook(() =>
        useFocusWithin<HTMLDivElement>({ onFocusChange })
      );
      act(() => result.current.ref(container));

      unmount();
      first.focus();

      expect(removeSpy).toHaveBeenCalledWith("focusin", expect.any(Function));
      expect(removeSpy).toHaveBeenCalledWith("focusout", expect.any(Function));
      expect(onFocusChange).not.toHaveBeenCalled();
    });

    it("returns a ref with a stable identity", () => {
      const { result, rerender } = renderHook(() =>
        useFocusWithin<HTMLDivElement>()
      );
      const first = result.current.ref;

      rerender();

      expect(result.current.ref).toBe(first);
    });
  });

  describe("rendering", () => {
    it("works with a ref attached by React", () => {
      const Demo = () => {
        const { ref, focused } = useFocusWithin<HTMLDivElement>();
        return createElement(
          "div",
          { ref, "data-testid": "box", "data-focused": String(focused) },
          createElement("input", { "aria-label": "name" })
        );
      };
      const { getByLabelText, getByTestId } = render(createElement(Demo));

      expect(getByTestId("box").dataset.focused).toBe("false");
      act(() => getByLabelText("name").focus());
      expect(getByTestId("box").dataset.focused).toBe("true");
    });

    it("renders false on the server", () => {
      const Demo = () => {
        const { ref, focused } = useFocusWithin<HTMLDivElement>();
        return createElement("div", { ref }, `focused:${focused}`);
      };

      expect(renderToString(createElement(Demo))).toContain("focused:false");
    });
  });

  describe("StrictMode", () => {
    it("tracks focus and leaves a single set of listeners", () => {
      const { container, first, outside } = setup();
      const addSpy = vi.spyOn(container, "addEventListener");
      const removeSpy = vi.spyOn(container, "removeEventListener");
      const { result, unmount } = renderHook(
        () => useFocusWithin<HTMLDivElement>(),
        { wrapper: StrictMode }
      );
      act(() => result.current.ref(container));

      act(() => first.focus());
      expect(result.current.focused).toBe(true);
      act(() => outside.focus());
      expect(result.current.focused).toBe(false);

      unmount();
      expect(removeSpy).toHaveBeenCalledTimes(addSpy.mock.calls.length);
    });
  });
});
