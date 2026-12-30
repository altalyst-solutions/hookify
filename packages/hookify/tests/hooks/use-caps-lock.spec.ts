import { act, renderHook } from "@testing-library/react";
import { createElement, StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useCapsLock } from "@/hooks";

/** Sends an event to the page inside `act`, as if it came from a focused field. */
const send = (event: Event, target: EventTarget = document.body) =>
  act(() => {
    target.dispatchEvent(event);
  });

/** Sends a key event that reports the given Caps Lock state. */
const key = (
  type: "keydown" | "keyup",
  name: string,
  on: boolean,
  init?: KeyboardEventInit
) =>
  send(
    new KeyboardEvent(type, {
      key: name,
      modifierCapsLock: on,
      bubbles: true,
      ...init,
    })
  );

/** Presses and releases Caps Lock, with the state reported by each event. */
const tapCapsLock = (onPress: boolean, onRelease: boolean) => {
  key("keydown", "CapsLock", onPress);
  key("keyup", "CapsLock", onRelease);
};

describe("useCapsLock", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    document.body.innerHTML = "";
  });

  it("returns false until an event reports the state", () => {
    const { result } = renderHook(() => useCapsLock());
    expect(result.current).toBe(false);

    key("keydown", "A", true);
    expect(result.current).toBe(true);
  });

  it("follows the state reported by any key", () => {
    const { result } = renderHook(() => useCapsLock());

    key("keydown", "A", true);
    expect(result.current).toBe(true);

    key("keydown", "a", false);
    expect(result.current).toBe(false);
  });

  it("reads the state from a click", () => {
    const { result } = renderHook(() => useCapsLock());

    send(
      new MouseEvent("mousedown", { modifierCapsLock: true, bubbles: true })
    );

    expect(result.current).toBe(true);
  });

  // The states each browser reports for the press and the release of the key.
  // The Linux rows were recorded from real key presses.
  it.each([
    { platform: "Chromium on Linux", on: [false, true], off: [true, true] },
    { platform: "Firefox on Linux", on: [true, true], off: [true, false] },
    { platform: "Windows", on: [true, true], off: [false, false] },
  ] as const)("turns on and off with the key in $platform", ({ on, off }) => {
    const { result } = renderHook(() => useCapsLock());

    for (let round = 0; round < 2; round++) {
      tapCapsLock(on[0], on[1]);
      expect(result.current).toBe(true);

      tapCapsLock(off[0], off[1]);
      expect(result.current).toBe(false);
    }
  });

  it("turns on and off on macOS, which sends one event for each", () => {
    const { result } = renderHook(() => useCapsLock());

    key("keydown", "CapsLock", true);
    expect(result.current).toBe(true);

    key("keyup", "CapsLock", false);
    expect(result.current).toBe(false);
  });

  it("stays on when the key that turns it on is held down", () => {
    const { result } = renderHook(() => useCapsLock());

    key("keydown", "CapsLock", true);
    key("keydown", "CapsLock", true, { repeat: true });
    key("keyup", "CapsLock", true);

    expect(result.current).toBe(true);
  });

  it("trusts the key again after the window loses focus", () => {
    const { result } = renderHook(() => useCapsLock());
    key("keydown", "A", true);

    // Turned off in another window, then back on here.
    send(new Event("blur"), window);
    tapCapsLock(true, true);

    expect(result.current).toBe(true);
  });

  it("ignores the plain events that browser autofill sends", () => {
    const onError = vi.fn((event: ErrorEvent) => event.preventDefault());
    window.addEventListener("error", onError);
    const { result } = renderHook(() => useCapsLock());
    key("keydown", "A", true);

    send(new Event("keydown", { bubbles: true }));
    send(new Event("keyup", { bubbles: true }));
    window.removeEventListener("error", onError);

    expect(onError).not.toHaveBeenCalled();
    expect(result.current).toBe(true);
  });

  it("sees events whose propagation is stopped", () => {
    const field = document.body.appendChild(document.createElement("input"));
    field.addEventListener("keydown", (event) => event.stopPropagation());
    const { result } = renderHook(() => useCapsLock());

    send(
      new KeyboardEvent("keydown", {
        key: "A",
        modifierCapsLock: true,
        bubbles: true,
      }),
      field
    );

    expect(result.current).toBe(true);
  });

  it("does not listen while disabled", () => {
    const add = vi.spyOn(window, "addEventListener");
    const { result } = renderHook(() => useCapsLock({ enabled: false }));

    key("keydown", "A", true);

    expect(result.current).toBe(false);
    expect(add.mock.calls.map(([type]) => type)).not.toContain("keydown");
  });

  it("returns false after being disabled and enabled again, until the next event", () => {
    const { result, rerender } = renderHook(
      ({ enabled }) => useCapsLock({ enabled }),
      { initialProps: { enabled: true } }
    );
    key("keydown", "A", true);

    rerender({ enabled: false });
    expect(result.current).toBe(false);

    rerender({ enabled: true });
    expect(result.current).toBe(false);

    key("keydown", "A", true);
    expect(result.current).toBe(true);
  });

  it("removes every listener on unmount, also in StrictMode", () => {
    const add = vi.spyOn(window, "addEventListener");
    const remove = vi.spyOn(window, "removeEventListener");
    /** The hook's own listeners in a list of calls, without the ones React adds. */
    const own = (calls: unknown[][]) =>
      calls.filter(([type]) =>
        ["keydown", "keyup", "mousedown", "blur"].includes(String(type))
      );

    const { result, unmount } = renderHook(() => useCapsLock(), {
      wrapper: StrictMode,
    });
    key("keydown", "A", true);
    expect(result.current).toBe(true);

    unmount();

    expect(own(add.mock.calls)).toHaveLength(8);
    expect(own(remove.mock.calls)).toEqual(own(add.mock.calls));
  });

  it("returns false when rendering on the server", () => {
    const Comp = () => createElement("span", null, String(useCapsLock()));

    expect(renderToString(createElement(Comp))).toContain("false");
  });
});
