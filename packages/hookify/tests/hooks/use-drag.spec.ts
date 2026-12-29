import { fireEvent, render, renderHook } from "@testing-library/react";
import { createElement, StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { UseDragOptions } from "@/hooks";
import { useDrag } from "@/hooks";

/** Renders a focusable element with the handlers spread onto it. */
const setup = <Start>(
  initialProps: UseDragOptions<Start> = {},
  { strict = false } = {}
) => {
  let dragging = false;
  const Handle = (props: UseDragOptions<Start>) => {
    const drag = useDrag(props);
    dragging = drag.dragging;
    return createElement("div", { tabIndex: 0, ...drag.handlers });
  };
  const view = render(createElement(Handle, initialProps), {
    wrapper: strict ? StrictMode : undefined,
  });
  return {
    element: view.container.firstElementChild as HTMLDivElement,
    isDragging: () => dragging,
    rerender: (props: UseDragOptions<Start>) =>
      view.rerender(createElement(Handle, props)),
    unmount: view.unmount,
  };
};

/** Presses the main button at 100, 100. */
const press = (element: Element, init: PointerEventInit = {}) =>
  fireEvent.pointerDown(element, {
    pointerId: 1,
    button: 0,
    clientX: 100,
    clientY: 100,
    ...init,
  });

/** Fires a pointer event on the window. */
const onWindow = (
  type: "pointerMove" | "pointerUp" | "pointerCancel",
  init: PointerEventInit = {}
) =>
  fireEvent[type](window, {
    pointerId: 1,
    clientX: 100,
    clientY: 100,
    ...init,
  });

afterEach(() => {
  vi.restoreAllMocks();
});

describe("useDrag", () => {
  it("reports the distance from the press and what onStart returned", () => {
    const onMove = vi.fn();
    const onEnd = vi.fn();
    const { element, isDragging } = setup({
      onStart: () => 240,
      onMove,
      onEnd,
    });

    press(element);
    expect(isDragging()).toBe(true);
    onWindow("pointerMove", { clientX: 130, clientY: 90 });
    onWindow("pointerUp", { clientX: 130, clientY: 90 });

    expect(onMove).toHaveBeenCalledTimes(1);
    expect(onMove).toHaveBeenCalledWith(
      expect.objectContaining({ x: 30, y: -10, start: 240 })
    );
    expect(onEnd).toHaveBeenCalledExactlyOnceWith({
      x: 30,
      y: -10,
      start: 240,
      moved: true,
      cancelled: false,
    });
    expect(isDragging()).toBe(false);
  });

  it("reports a press without movement as not moved", () => {
    const onMove = vi.fn();
    const onEnd = vi.fn();
    const { element } = setup({ onMove, onEnd });

    press(element);
    onWindow("pointerMove");
    onWindow("pointerUp");

    expect(onMove).not.toHaveBeenCalled();
    expect(onEnd).toHaveBeenCalledWith(
      expect.objectContaining({ moved: false, start: undefined })
    );
  });

  it("reports a position that only the release has", () => {
    const onMove = vi.fn();
    const { element } = setup({ onMove });

    press(element);
    onWindow("pointerUp", { clientX: 105 });

    expect(onMove).toHaveBeenCalledWith(expect.objectContaining({ x: 5 }));
  });

  it("ignores buttons other than the main one", () => {
    const onStart = vi.fn();
    const { element, isDragging } = setup({ onStart });

    press(element, { button: 2 });

    expect(onStart).not.toHaveBeenCalled();
    expect(isDragging()).toBe(false);
  });

  it("prevents the default action of the press and focuses the element", () => {
    const { element } = setup();

    const allowed = press(element);

    expect(allowed).toBe(false);
    expect(document.activeElement).toBe(element);
  });

  it("captures the pointer and releases it when the drag ends", () => {
    const { element } = setup();
    element.setPointerCapture = vi.fn();
    element.hasPointerCapture = () => true;
    element.releasePointerCapture = vi.fn();

    press(element);
    expect(element.setPointerCapture).toHaveBeenCalledWith(1);
    onWindow("pointerUp");

    expect(element.releasePointerCapture).toHaveBeenCalledWith(1);
  });

  it("follows only the pointer that started the drag", () => {
    const onStart = vi.fn();
    const onMove = vi.fn();
    const onEnd = vi.fn();
    const { element, isDragging } = setup({ onStart, onMove, onEnd });

    press(element);
    press(element, { pointerId: 2 });
    onWindow("pointerMove", { pointerId: 2, clientX: 200 });
    onWindow("pointerUp", { pointerId: 2 });
    onWindow("pointerCancel", { pointerId: 2 });

    expect(onStart).toHaveBeenCalledTimes(1);
    expect(onMove).not.toHaveBeenCalled();
    expect(onEnd).not.toHaveBeenCalled();
    expect(isDragging()).toBe(true);
  });

  it("marks a drag the browser cancels and keeps the last distance", () => {
    const onEnd = vi.fn();
    const { element } = setup({ onEnd });

    press(element);
    onWindow("pointerMove", { clientX: 120 });
    onWindow("pointerCancel", { clientX: 0, clientY: 0 });

    expect(onEnd).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ x: 20, y: 0, cancelled: true })
    );
  });

  it("ends once when a release and a lost capture both happen", () => {
    const onEnd = vi.fn();
    const { element } = setup({ onEnd });

    press(element);
    onWindow("pointerUp");
    fireEvent.lostPointerCapture(element, { pointerId: 1 });
    onWindow("pointerUp");

    expect(onEnd).toHaveBeenCalledTimes(1);
  });

  it("ends when the mouse moves with the main button up", () => {
    const onMove = vi.fn();
    const onEnd = vi.fn();
    const { element } = setup({ onMove, onEnd });

    press(element);
    onWindow("pointerMove", {
      pointerType: "mouse",
      buttons: 1,
      clientX: 110,
    });
    onWindow("pointerMove", {
      pointerType: "mouse",
      buttons: 2,
      clientX: 150,
    });

    expect(onMove).toHaveBeenCalledTimes(1);
    expect(onEnd).toHaveBeenCalledWith(
      expect.objectContaining({ x: 10, cancelled: false })
    );
  });

  it("cancels a drag whose release was lost when the pointer presses again", () => {
    const onEnd = vi.fn();
    const { element, isDragging } = setup({ onEnd });

    press(element);
    press(element);

    expect(onEnd).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ cancelled: true })
    );
    expect(isDragging()).toBe(true);
  });

  it("goes on when the release is stopped from propagating", () => {
    const onEnd = vi.fn();
    const { element } = setup({ onEnd });
    element.addEventListener("pointerup", (event) => event.stopPropagation());

    press(element);
    fireEvent.pointerUp(element, { pointerId: 1 });

    expect(onEnd).toHaveBeenCalledTimes(1);
  });

  it("goes on after the element is removed from the document", () => {
    const onEnd = vi.fn();
    const Panel = ({ open }: { open: boolean }) => {
      const { handlers } = useDrag({ onEnd });
      return open ? createElement("div", handlers) : null;
    };
    const view = render(createElement(Panel, { open: true }));

    press(view.container.firstElementChild as Element);
    view.rerender(createElement(Panel, { open: false }));
    onWindow("pointerUp");

    expect(onEnd).toHaveBeenCalledTimes(1);
  });

  it("does nothing while disabled", () => {
    const onStart = vi.fn();
    const { element } = setup({ enabled: false, onStart });

    const allowed = press(element);

    expect(allowed).toBe(true);
    expect(onStart).not.toHaveBeenCalled();
  });

  it("cancels the drag when disabled during it", () => {
    const onEnd = vi.fn();
    const { element, rerender, isDragging } = setup({ onEnd });

    press(element);
    rerender({ enabled: false, onEnd });

    expect(onEnd).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ cancelled: true })
    );
    expect(isDragging()).toBe(false);
  });

  it("uses the latest callbacks during a drag", () => {
    const first = vi.fn();
    const second = vi.fn();
    const { element, rerender } = setup({ onMove: first });

    press(element);
    rerender({ onMove: second });
    onWindow("pointerMove", { clientX: 110 });

    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });

  it("removes its listeners on unmount without calling onEnd", () => {
    const remove = vi.spyOn(window, "removeEventListener");
    const onMove = vi.fn();
    const onEnd = vi.fn();
    const { element, unmount } = setup({ onMove, onEnd });

    press(element);
    unmount();
    onWindow("pointerMove", { clientX: 110 });
    onWindow("pointerUp");

    expect(remove).toHaveBeenCalledWith(
      "pointermove",
      expect.any(Function),
      true
    );
    expect(onMove).not.toHaveBeenCalled();
    expect(onEnd).not.toHaveBeenCalled();
  });

  it("works under StrictMode", () => {
    const onEnd = vi.fn();
    const { element, isDragging } = setup({ onEnd }, { strict: true });

    press(element);
    expect(isDragging()).toBe(true);
    onWindow("pointerUp");

    expect(onEnd).toHaveBeenCalledTimes(1);
  });

  it("keeps the handlers stable", () => {
    const { result, rerender } = renderHook(() => useDrag());
    const { handlers } = result.current;

    rerender();

    expect(result.current.handlers).toBe(handlers);
  });

  it("is not dragging on the server", () => {
    const Component = () => String(useDrag().dragging);

    expect(renderToString(createElement(Component))).toBe("false");
  });
});
