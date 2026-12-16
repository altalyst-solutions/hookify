import { act, fireEvent, renderHook } from "@testing-library/react";
import { createElement, StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useHotkey } from "@/hooks";

/** Presses a key on a target, inside `act`, and returns whether the default action was left alone. */
const press = (
  init: KeyboardEventInit,
  target: Window | Document | Element = document.body
): boolean => {
  let notCancelled = true;
  act(() => {
    notCancelled = fireEvent.keyDown(target, { bubbles: true, ...init });
  });
  return notCancelled;
};

/** Makes `mod` mean Cmd (true) or Ctrl (false). */
const setApple = (apple: boolean) =>
  vi
    .spyOn(window.navigator, "platform", "get")
    .mockReturnValue(apple ? "MacIntel" : "Win32");

describe("useHotkey", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    document.body.innerHTML = "";
  });

  it("calls the handler with the event when the shortcut is pressed", () => {
    setApple(false);
    const handler = vi.fn();
    renderHook(() => useHotkey("mod+k", handler));

    press({ key: "k", ctrlKey: true });

    expect(handler).toHaveBeenCalledTimes(1);
    expect(handler.mock.calls[0]?.[0]).toBeInstanceOf(KeyboardEvent);
  });

  it("treats mod as Ctrl away from Apple platforms", () => {
    setApple(false);
    const handler = vi.fn();
    renderHook(() => useHotkey("mod+k", handler));

    press({ key: "k", metaKey: true });
    expect(handler).not.toHaveBeenCalled();

    press({ key: "k", ctrlKey: true });
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it("treats mod as Cmd on Apple platforms", () => {
    setApple(true);
    const handler = vi.fn();
    renderHook(() => useHotkey("mod+k", handler));

    press({ key: "k", ctrlKey: true });
    expect(handler).not.toHaveBeenCalled();

    press({ key: "k", metaKey: true });
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it("matches the key regardless of case and modifier order", () => {
    setApple(false);
    const handler = vi.fn();
    renderHook(() => useHotkey("Shift+Mod+K", handler));

    press({ key: "K", ctrlKey: true, shiftKey: true });

    expect(handler).toHaveBeenCalledTimes(1);
  });

  it("accepts the other names for the modifiers", () => {
    const handler = vi.fn();
    renderHook(() =>
      useHotkey(
        ["control+a", "cmd+b", "command+c", "option+d", "meta+e"],
        handler
      )
    );

    press({ key: "a", ctrlKey: true });
    press({ key: "b", metaKey: true });
    press({ key: "c", metaKey: true });
    press({ key: "d", altKey: true });
    press({ key: "e", metaKey: true });

    expect(handler).toHaveBeenCalledTimes(5);
  });

  it("does not match when an extra modifier is held", () => {
    setApple(false);
    const handler = vi.fn();
    renderHook(() => useHotkey("mod+k", handler));

    press({ key: "k", ctrlKey: true, shiftKey: true });
    press({ key: "k", ctrlKey: true, altKey: true });
    press({ key: "k", ctrlKey: true, metaKey: true });
    press({ key: "k" });

    expect(handler).not.toHaveBeenCalled();
  });

  it("does not match a different key", () => {
    const handler = vi.fn();
    renderHook(() => useHotkey("ctrl+k", handler));

    press({ key: "j", ctrlKey: true });

    expect(handler).not.toHaveBeenCalled();
  });

  it("ignores shift for a symbol, which key already reports", () => {
    const handler = vi.fn();
    renderHook(() => useHotkey("?", handler));

    press({ key: "?", shiftKey: true });
    press({ key: "/" });

    expect(handler).toHaveBeenCalledTimes(1);
  });

  it("requires shift when the shortcut names it for a letter", () => {
    const handler = vi.fn();
    renderHook(() => useHotkey("shift+a", handler));

    press({ key: "a" });
    expect(handler).not.toHaveBeenCalled();

    press({ key: "A", shiftKey: true });
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it("accepts friendly names for awkward keys", () => {
    const handler = vi.fn();
    renderHook(() =>
      useHotkey(["esc", "space", "plus", "up", "del", "return"], handler)
    );

    press({ key: "Escape" });
    press({ key: " " });
    press({ key: "+", shiftKey: true });
    press({ key: "ArrowUp" });
    press({ key: "Delete" });
    press({ key: "Enter" });

    expect(handler).toHaveBeenCalledTimes(6);
  });

  it("falls back to the physical key when Alt changes the character", () => {
    const handler = vi.fn();
    renderHook(() => useHotkey(["alt+k", "alt+1"], handler));

    press({ key: "˚", code: "KeyK", altKey: true });
    press({ key: "¡", code: "Digit1", altKey: true });
    press({ key: "˚", code: "KeyJ", altKey: true });

    expect(handler).toHaveBeenCalledTimes(2);
  });

  it("does not use the physical key without Alt", () => {
    const handler = vi.fn();
    renderHook(() => useHotkey("ctrl+k", handler));

    press({ key: "j", code: "KeyK", ctrlKey: true });

    expect(handler).not.toHaveBeenCalled();
  });

  it("runs the handler for any shortcut in an array", () => {
    const handler = vi.fn();
    renderHook(() => useHotkey(["ctrl+k", "ctrl+/"], handler));

    press({ key: "k", ctrlKey: true });
    press({ key: "/", ctrlKey: true });

    expect(handler).toHaveBeenCalledTimes(2);
  });

  it("does not resubscribe when given a new array with the same shortcuts", () => {
    const add = vi.spyOn(window, "addEventListener");
    const { rerender } = renderHook(() =>
      useHotkey(["ctrl+a", "ctrl+b"], vi.fn())
    );
    const added = () => add.mock.calls.filter(([type]) => type === "keydown");
    const before = added().length;

    rerender();
    rerender();

    expect(added()).toHaveLength(before);
  });

  it("prevents the default action by default", () => {
    const handler = vi.fn();
    renderHook(() => useHotkey("ctrl+s", handler));

    expect(press({ key: "s", ctrlKey: true })).toBe(false);
  });

  it("leaves the default action alone when preventDefault is false", () => {
    const handler = vi.fn();
    renderHook(() => useHotkey("ctrl+s", handler, { preventDefault: false }));

    expect(press({ key: "s", ctrlKey: true })).toBe(true);
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it("does not prevent the default action when nothing matches", () => {
    renderHook(() => useHotkey("ctrl+s", vi.fn()));

    expect(press({ key: "x", ctrlKey: true })).toBe(true);
  });

  it("stops listening while enabled is false and resumes when it turns true", () => {
    const handler = vi.fn();
    const { rerender } = renderHook(
      ({ enabled }) => useHotkey("ctrl+k", handler, { enabled }),
      { initialProps: { enabled: false } }
    );

    press({ key: "k", ctrlKey: true });
    expect(handler).not.toHaveBeenCalled();

    rerender({ enabled: true });
    press({ key: "k", ctrlKey: true });
    expect(handler).toHaveBeenCalledTimes(1);

    rerender({ enabled: false });
    press({ key: "k", ctrlKey: true });
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it("listens on the given element only", () => {
    const handler = vi.fn();
    const panel = document.createElement("div");
    const outside = document.createElement("div");
    document.body.append(panel, outside);
    renderHook(() => useHotkey("ctrl+k", handler, { target: panel }));

    press({ key: "k", ctrlKey: true }, outside);
    expect(handler).not.toHaveBeenCalled();

    press({ key: "k", ctrlKey: true }, panel);
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it("listens on a ref and attaches nothing for an empty ref", () => {
    const handler = vi.fn();
    const empty = { current: null };
    renderHook(() => useHotkey("ctrl+k", handler, { target: empty }));

    press({ key: "k", ctrlKey: true });

    expect(handler).not.toHaveBeenCalled();
  });

  it("attaches nothing for a null target", () => {
    const handler = vi.fn();
    renderHook(() => useHotkey("ctrl+k", handler, { target: null }));

    press({ key: "k", ctrlKey: true });

    expect(handler).not.toHaveBeenCalled();
  });

  it("listens on window when the target is window", () => {
    const handler = vi.fn();
    renderHook(() => useHotkey("ctrl+k", handler, { target: window }));

    press({ key: "k", ctrlKey: true }, window);

    expect(handler).toHaveBeenCalledTimes(1);
  });

  describe("form fields", () => {
    it.each(["input", "textarea", "select"])(
      "ignores a shortcut without ctrl or meta in a %s",
      (tag) => {
        const handler = vi.fn();
        const field = document.createElement(tag);
        document.body.append(field);
        renderHook(() => useHotkey("/", handler));

        press({ key: "/" }, field);
        expect(handler).not.toHaveBeenCalled();

        press({ key: "/" });
        expect(handler).toHaveBeenCalledTimes(1);
      }
    );

    it("ignores a shortcut in an editable element", () => {
      const handler = vi.fn();
      const editable = document.createElement("div");
      Object.defineProperty(editable, "isContentEditable", { value: true });
      document.body.append(editable);
      renderHook(() => useHotkey("/", handler));

      press({ key: "/" }, editable);

      expect(handler).not.toHaveBeenCalled();
    });

    it("fires in a field when enableOnFormTags is true", () => {
      const handler = vi.fn();
      const field = document.createElement("input");
      document.body.append(field);
      renderHook(() => useHotkey("/", handler, { enableOnFormTags: true }));

      press({ key: "/" }, field);

      expect(handler).toHaveBeenCalledTimes(1);
    });

    it("always fires a shortcut with ctrl, meta or mod in a field", () => {
      setApple(false);
      const handler = vi.fn();
      const field = document.createElement("input");
      document.body.append(field);
      renderHook(() => useHotkey(["ctrl+a", "meta+b", "mod+c"], handler));

      press({ key: "a", ctrlKey: true }, field);
      press({ key: "b", metaKey: true }, field);
      press({ key: "c", ctrlKey: true }, field);

      expect(handler).toHaveBeenCalledTimes(3);
    });
  });

  describe("key repeat and composition", () => {
    it("ignores the repeated presses of a held key", () => {
      const handler = vi.fn();
      renderHook(() => useHotkey("ctrl+k", handler));

      press({ key: "k", ctrlKey: true });
      press({ key: "k", ctrlKey: true, repeat: true });
      press({ key: "k", ctrlKey: true, repeat: true });

      expect(handler).toHaveBeenCalledTimes(1);
    });

    it("runs for repeated presses when repeat is true", () => {
      const handler = vi.fn();
      renderHook(() => useHotkey("ctrl+k", handler, { repeat: true }));

      press({ key: "k", ctrlKey: true });
      press({ key: "k", ctrlKey: true, repeat: true });

      expect(handler).toHaveBeenCalledTimes(2);
    });

    it("ignores key presses while an input method is composing", () => {
      const handler = vi.fn();
      renderHook(() => useHotkey("ctrl+k", handler));

      press({ key: "k", ctrlKey: true, isComposing: true });

      expect(handler).not.toHaveBeenCalled();
    });
  });

  describe("invalid shortcuts", () => {
    it.each(["", "mod+", "hyper+k", "mod++"])(
      "never fires for %j and warns in development",
      (combo) => {
        const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
        const handler = vi.fn();
        renderHook(() => useHotkey(combo, handler));

        press({ key: "k", ctrlKey: true });
        press({ key: "+", ctrlKey: true });

        expect(handler).not.toHaveBeenCalled();
        expect(warn).toHaveBeenCalledTimes(1);
        expect(warn.mock.calls[0]?.[0]).toContain("is not a valid shortcut");
      }
    );

    it("still fires the valid shortcuts in the same array", () => {
      vi.spyOn(console, "warn").mockImplementation(() => {});
      const handler = vi.fn();
      renderHook(() => useHotkey(["nope+k", "ctrl+k"], handler));

      press({ key: "k", ctrlKey: true });

      expect(handler).toHaveBeenCalledTimes(1);
    });

    it("does not warn for valid shortcuts", () => {
      const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
      renderHook(() => useHotkey("mod+k", vi.fn()));

      expect(warn).not.toHaveBeenCalled();
    });
  });

  it("calls the latest handler without resubscribing", () => {
    const first = vi.fn();
    const second = vi.fn();
    const add = vi.spyOn(window, "addEventListener");
    const { rerender } = renderHook(
      ({ handler }) => useHotkey("ctrl+k", handler),
      { initialProps: { handler: first } }
    );
    const before = add.mock.calls.length;

    rerender({ handler: second });
    press({ key: "k", ctrlKey: true });

    expect(add.mock.calls).toHaveLength(before);
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });

  it("follows a changed shortcut", () => {
    const handler = vi.fn();
    const { rerender } = renderHook(({ combo }) => useHotkey(combo, handler), {
      initialProps: { combo: "ctrl+a" },
    });

    rerender({ combo: "ctrl+b" });
    press({ key: "a", ctrlKey: true });
    expect(handler).not.toHaveBeenCalled();

    press({ key: "b", ctrlKey: true });
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it("stops listening on unmount", () => {
    const handler = vi.fn();
    const { unmount } = renderHook(() => useHotkey("ctrl+k", handler));

    unmount();
    press({ key: "k", ctrlKey: true });

    expect(handler).not.toHaveBeenCalled();
  });

  it("calls the handler once per press under StrictMode", () => {
    const handler = vi.fn();
    renderHook(() => useHotkey("ctrl+k", handler), { wrapper: StrictMode });

    press({ key: "k", ctrlKey: true });

    expect(handler).toHaveBeenCalledTimes(1);
  });

  it("renders on the server without touching the browser", () => {
    const Probe = () => {
      useHotkey("mod+k", vi.fn());
      return createElement("span", null, "ok");
    };

    expect(renderToString(createElement(Probe))).toContain("ok");
  });
});
