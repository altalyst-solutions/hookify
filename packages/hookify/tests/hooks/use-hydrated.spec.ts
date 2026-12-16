import { act, renderHook } from "@testing-library/react";
import { createElement, StrictMode } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { useHydrated } from "@/hooks";

describe("useHydrated", () => {
  it("returns true on the first client render", () => {
    const seen: boolean[] = [];
    renderHook(() => {
      const hydrated = useHydrated();
      seen.push(hydrated);
      return hydrated;
    });

    expect(seen[0]).toBe(true);
  });

  it("returns true under StrictMode", () => {
    const { result } = renderHook(() => useHydrated(), {
      wrapper: StrictMode,
    });

    expect(result.current).toBe(true);
  });

  it("returns false when rendered on the server", () => {
    const Probe = () => createElement("span", null, String(useHydrated()));

    expect(renderToString(createElement(Probe))).toContain("false");
  });

  it("renders the server value while hydrating, then true", async () => {
    const renders: boolean[] = [];
    const Probe = () => {
      const hydrated = useHydrated();
      renders.push(hydrated);
      return createElement("span", null, String(hydrated));
    };
    const container = document.createElement("div");
    container.innerHTML = renderToString(createElement(Probe));
    renders.length = 0;
    const onRecoverableError = vi.fn();

    await act(async () => {
      hydrateRoot(container, createElement(Probe), { onRecoverableError });
    });

    expect(renders[0]).toBe(false);
    expect(renders.at(-1)).toBe(true);
    expect(container.textContent).toBe("true");
    expect(onRecoverableError).not.toHaveBeenCalled();
  });

  it("keeps returning true across re-renders", () => {
    const { result, rerender } = renderHook(() => useHydrated());

    rerender();
    rerender();

    expect(result.current).toBe(true);
  });
});
