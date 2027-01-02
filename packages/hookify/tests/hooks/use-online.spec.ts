import { act, renderHook } from "@testing-library/react";
import { createElement, StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useOnline, type UseOnlineOptions } from "@/hooks";
import { installOnlineStatus, type OnlineStatusController } from "@/testing";

describe("useOnline", () => {
  let network: OnlineStatusController;

  beforeEach(() => {
    network = installOnlineStatus();
  });

  afterEach(() => network.restore());

  const setOnline = (online: boolean) =>
    act(() => {
      network.setOnline(online);
    });

  it("follows the browser going offline and back online", () => {
    const { result } = renderHook(() => useOnline());
    expect(result.current).toBe(true);

    setOnline(false);
    expect(result.current).toBe(false);

    setOnline(true);
    expect(result.current).toBe(true);
  });

  it("starts offline when the browser already is, without calling onChange", () => {
    network.setOnline(false);
    const onChange = vi.fn();

    const { result } = renderHook(() => useOnline({ onChange }));

    expect(result.current).toBe(false);
    expect(onChange).not.toHaveBeenCalled();
  });

  it("calls onChange once for each change", () => {
    const onChange = vi.fn();
    const { rerender } = renderHook(() => useOnline({ onChange }));

    setOnline(false);
    rerender();
    setOnline(true);

    expect(onChange.mock.calls).toEqual([[false], [true]]);
  });

  it("uses the latest onChange without subscribing again", () => {
    const first = vi.fn();
    const second = vi.fn();
    const { rerender } = renderHook(
      (options: UseOnlineOptions) => useOnline(options),
      { initialProps: { onChange: first } }
    );

    rerender({ onChange: second });
    setOnline(false);

    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledWith(false);
    expect(network.listenersAdded).toBe(2);
  });

  it("removes its listeners and stops calling onChange on unmount", () => {
    const onChange = vi.fn();
    const { unmount } = renderHook(() => useOnline({ onChange }));

    unmount();
    setOnline(false);

    expect(network.listenerCount).toBe(0);
    expect(onChange).not.toHaveBeenCalled();
  });

  it("keeps one subscription and calls onChange once in StrictMode", () => {
    const onChange = vi.fn();
    renderHook(() => useOnline({ onChange }), { wrapper: StrictMode });

    setOnline(false);

    expect(network.listenerCount).toBe(2);
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("assumes online on the server", () => {
    network.setOnline(false);
    const Probe = () => createElement("p", null, String(useOnline()));

    expect(renderToString(createElement(Probe))).toBe("<p>true</p>");
    expect(network.listenersAdded).toBe(0);
  });

  it("calls onChange after hydrating in a browser that is offline", () => {
    network.setOnline(false);
    const onChange = vi.fn();
    const container = document.createElement("div");
    container.innerHTML = "true";

    const { result } = renderHook(() => useOnline({ onChange }), {
      container: document.body.appendChild(container),
      hydrate: true,
    });

    expect(result.current).toBe(false);
    expect(onChange.mock.calls).toEqual([[false]]);
    container.remove();
  });
});
