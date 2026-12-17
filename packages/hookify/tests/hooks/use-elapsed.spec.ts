import { act, renderHook } from "@testing-library/react";
import { createElement, StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { useElapsed } from "@/hooks";

const advance = (ms: number) => {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
};

describe("useElapsed", () => {
  it("is false at first and true once active has lasted long enough", () => {
    const { result } = renderHook(() => useElapsed(true, 1000));
    expect(result.current).toBe(false);

    advance(999);
    expect(result.current).toBe(false);

    advance(1);
    expect(result.current).toBe(true);
  });

  it("stays false while it is not active", () => {
    const { result } = renderHook(() => useElapsed(false, 1000));

    advance(5000);

    expect(result.current).toBe(false);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("starts counting when it becomes active", () => {
    const { result, rerender } = renderHook(
      ({ active }) => useElapsed(active, 1000),
      { initialProps: { active: false } }
    );
    advance(5000);

    rerender({ active: true });
    advance(999);
    expect(result.current).toBe(false);

    advance(1);
    expect(result.current).toBe(true);
  });

  it("is false in the same render that active becomes false", () => {
    const seen: boolean[] = [];
    const { rerender } = renderHook(
      ({ active }) => {
        const value = useElapsed(active, 1000);
        seen.push(value);
        return value;
      },
      { initialProps: { active: true } }
    );
    advance(1000);
    seen.length = 0;

    rerender({ active: false });

    expect(seen[0]).toBe(false);
  });

  it("counts from zero each time it becomes active again", () => {
    const { result, rerender } = renderHook(
      ({ active }) => useElapsed(active, 1000),
      { initialProps: { active: true } }
    );
    advance(600);
    rerender({ active: false });
    advance(5000);

    rerender({ active: true });
    advance(999);
    expect(result.current).toBe(false);

    advance(1);
    expect(result.current).toBe(true);
  });

  it("starts the count again when afterMs changes while active", () => {
    const { result, rerender } = renderHook(
      ({ afterMs }) => useElapsed(true, afterMs),
      { initialProps: { afterMs: 1000 } }
    );
    advance(900);

    rerender({ afterMs: 2000 });
    advance(1999);
    expect(result.current).toBe(false);

    advance(1);
    expect(result.current).toBe(true);
  });

  it("goes back to false when afterMs changes after it has elapsed", () => {
    const { result, rerender } = renderHook(
      ({ afterMs }) => useElapsed(true, afterMs),
      { initialProps: { afterMs: 1000 } }
    );
    advance(1000);
    expect(result.current).toBe(true);

    rerender({ afterMs: 3000 });
    expect(result.current).toBe(false);

    advance(3000);
    expect(result.current).toBe(true);
  });

  it("renders only when the result changes", () => {
    let renders = 0;
    renderHook(() => {
      renders += 1;
      return useElapsed(true, 1000);
    });

    advance(500);
    expect(renders).toBe(1);

    advance(500);
    expect(renders).toBe(2);
  });

  it("becomes true on the next tick for 0 or a negative value", () => {
    const { result } = renderHook(() => useElapsed(true, -5));
    expect(result.current).toBe(false);

    advance(0);
    expect(result.current).toBe(true);
  });

  it("caps a delay above the timer limit instead of firing at once", () => {
    const { result } = renderHook(() => useElapsed(true, Infinity));

    advance(1000);
    expect(result.current).toBe(false);

    advance(2 ** 31);
    expect(result.current).toBe(true);
  });

  it("clears the timer on unmount", () => {
    const { unmount } = renderHook(() => useElapsed(true, 1000));
    expect(vi.getTimerCount()).toBe(1);

    unmount();

    expect(vi.getTimerCount()).toBe(0);
  });

  it("clears the timer when it stops being active", () => {
    const { rerender } = renderHook(({ active }) => useElapsed(active, 1000), {
      initialProps: { active: true },
    });

    rerender({ active: false });

    expect(vi.getTimerCount()).toBe(0);
  });

  it("works under StrictMode", () => {
    const { result } = renderHook(() => useElapsed(true, 1000), {
      wrapper: StrictMode,
    });
    expect(vi.getTimerCount()).toBe(1);

    advance(1000);

    expect(result.current).toBe(true);
  });

  it("is false when rendered on the server", () => {
    const Probe = () =>
      createElement("span", null, String(useElapsed(true, 1000)));

    expect(renderToString(createElement(Probe))).toContain("false");
  });
});
