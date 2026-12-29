import type { PointerEvent as ReactPointerEvent } from "react";
import { useCallback, useEffect, useRef, useState } from "react";

import { useLatest } from "./use-latest";

/** What {@link UseDragOptions.onMove} is called with. */
export interface UseDragMoveInfo<Start = undefined> {
  /** How far the pointer is from where the drag started, to the right, in CSS pixels. */
  x: number;
  /** How far the pointer is from where the drag started, downwards, in CSS pixels. */
  y: number;
  /** What `onStart` returned, or `undefined` without an `onStart`. */
  start: Start;
  /** The browser's event for this position. */
  event: PointerEvent;
}

/** What {@link UseDragOptions.onEnd} is called with. */
export interface UseDragEndInfo<Start = undefined> {
  /** The last distance to the right from where the drag started, in CSS pixels. */
  x: number;
  /** The last distance downwards from where the drag started, in CSS pixels. */
  y: number;
  /** What `onStart` returned, or `undefined` without an `onStart`. */
  start: Start;
  /**
   * Whether the pointer ever left the point it was pressed on, even if it came
   * back. `false` means a plain click or tap.
   */
  moved: boolean;
  /**
   * Whether the drag was given up and not released: the browser cancelled the
   * pointer, or `enabled` became `false`. Use it to put things back.
   */
  cancelled: boolean;
}

/** Options for {@link useDrag}. */
export interface UseDragOptions<
  Start = undefined,
  T extends Element = Element,
> {
  /**
   * Whether dragging is allowed. While `false` a press does nothing, and
   * turning it off during a drag cancels that drag. Default is `true`.
   */
  enabled?: boolean;
  /**
   * Called on the press that starts a drag. What it returns is passed to
   * `onMove` and `onEnd` as `start`, for example the size being changed.
   */
  onStart?: (event: ReactPointerEvent<T>) => Start;
  /** Called each time the pointer's position changes during a drag. */
  onMove?: (info: UseDragMoveInfo<Start>) => void;
  /**
   * Called once when a drag ends, however it ends. It is not called when the
   * component unmounts during a drag.
   */
  onEnd?: (info: UseDragEndInfo<Start>) => void;
}

/** The object returned by {@link useDrag}. */
export interface UseDragResult<T extends Element = Element> {
  /** Whether a drag is going on. `false` on the server. */
  dragging: boolean;
  /** Spread these onto the element to drag. The object is stable. */
  handlers: {
    /** Starts a drag on a press of the main button. */
    onPointerDown: (event: ReactPointerEvent<T>) => void;
  };
}

/** The drag that is going on. */
interface ActiveDrag {
  /** The pointer that started it. Other pointers are ignored. */
  pointerId: number;
  /** Stops following the pointer without calling anything. */
  stop: () => void;
  /** Stops following the pointer and calls `onEnd`. */
  end: (cancelled: boolean) => void;
}

/**
 * Follows a pointer that is pressed on an element and dragged, for things such
 * as resizing a panel, moving a floating box or drawing a selection.
 *
 * A press of the main mouse button, a finger or a pen starts a drag. The
 * pointer is captured and followed on the window, so the drag goes on outside
 * the element and the window, and even if the element is removed. Only the
 * pointer that started the drag moves or ends it, and `onEnd` is called once.
 *
 * The press has its default action prevented, so the browser does not select
 * text, and the element is focused without scrolling, if it can be focused.
 * Set `touch-action: none` (or `pan-x` / `pan-y`) on the element in CSS, or the
 * browser takes a touch for scrolling and cancels the drag.
 *
 * The hook reports distances only. Limits, keyboard support and saving the
 * result are up to you. It is not drag and drop: nothing is dropped onto a
 * target.
 *
 * The latest options are always used and `handlers` is stable. Unmounting
 * during a drag removes the listeners without calling `onEnd`.
 *
 * @typeParam Start - What `onStart` returns, inferred from it.
 * @typeParam T - The type of element the handlers are spread onto.
 * @param options - See {@link UseDragOptions | UseDragOptions}.
 * @returns Whether a drag is going on, and the `handlers` for the element.
 *
 * @example
 * ```tsx
 * const Splitter = () => {
 *   const [width, setWidth] = useState(240);
 *   const { dragging, handlers } = useDrag({
 *     onStart: () => width,
 *     onMove: ({ x, start }) => setWidth(Math.max(120, start + x)),
 *   });
 *
 *   return (
 *     <div style={{ display: "flex" }}>
 *       <nav style={{ width }} />
 *       <div
 *         role="separator"
 *         data-dragging={dragging || undefined}
 *         style={{ width: 8, cursor: "col-resize", touchAction: "none" }}
 *         {...handlers}
 *       />
 *     </div>
 *   );
 * };
 * ```
 *
 * @example
 * ```tsx
 * // Put the box back when the drag is cancelled, and tell a click from a drag
 * const { handlers } = useDrag({
 *   onStart: () => position,
 *   onMove: ({ x, y, start }) => setPosition({ x: start.x + x, y: start.y + y }),
 *   onEnd: ({ start, moved, cancelled }) => {
 *     if (cancelled) setPosition(start);
 *     else if (!moved) toggle();
 *   },
 * });
 * ```
 *
 * @see {@link https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events | Pointer events}
 * @see {@link https://developer.mozilla.org/en-US/docs/Web/CSS/touch-action | touch-action}
 *
 * For a live, editable example, see the [useDrag docs page](https://altalyst-solutions.github.io/hookify/hooks/use-drag).
 */
export const useDrag = <Start = undefined, T extends Element = Element>(
  options?: UseDragOptions<Start, T>
): UseDragResult<T> => {
  const enabled = options?.enabled ?? true;
  const optionsRef = useLatest(options);
  const [dragging, setDragging] = useState(false);
  /** The drag being followed, or `null`. */
  const dragRef = useRef<ActiveDrag | null>(null);

  const onPointerDown = useCallback(
    (event: ReactPointerEvent<T>) => {
      if (optionsRef.current?.enabled === false || event.button !== 0) return;
      const { pointerId, clientX, clientY } = event;
      const previous = dragRef.current;
      if (previous) {
        if (previous.pointerId !== pointerId) return;
        // The same pointer can only be pressed again if its release was lost.
        previous.end(true);
      }

      const element: Element & Partial<HTMLOrSVGElement> = event.currentTarget;
      /** The element's own window, which differs inside an iframe. */
      const view = element.ownerDocument.defaultView ?? window;
      const start = optionsRef.current?.onStart?.(event) as Start;

      // Stops text selection. It also stops the press from focusing, so do that
      // here; `focusVisible` keeps the keyboard focus ring away.
      event.preventDefault();
      element.focus?.({
        preventScroll: true,
        focusVisible: false,
      } as FocusOptions);
      element.setPointerCapture?.(pointerId);

      let x = 0;
      let y = 0;
      let moved = false;

      const moveTo = (next: PointerEvent) => {
        const nextX = next.clientX - clientX;
        const nextY = next.clientY - clientY;
        if (nextX === x && nextY === y) return;
        x = nextX;
        y = nextY;
        moved = true;
        optionsRef.current?.onMove?.({ x, y, start, event: next });
      };

      const handleMove = (next: PointerEvent) => {
        if (next.pointerId !== pointerId) return;
        // With another button still held, or after a release the page never
        // saw, the main button is up but no `pointerup` comes.
        if (next.pointerType === "mouse" && !(next.buttons & 1)) end(false);
        else moveTo(next);
      };
      const handleUp = (next: PointerEvent) => {
        if (next.pointerId !== pointerId) return;
        moveTo(next);
        end(false);
      };
      const handleCancel = (next: PointerEvent) => {
        if (next.pointerId === pointerId) end(true);
      };

      const stop = () => {
        view.removeEventListener("pointermove", handleMove, true);
        view.removeEventListener("pointerup", handleUp, true);
        view.removeEventListener("pointercancel", handleCancel, true);
        if (element.hasPointerCapture?.(pointerId)) {
          element.releasePointerCapture(pointerId);
        }
        dragRef.current = null;
        setDragging(false);
      };
      const end = (cancelled: boolean) => {
        stop();
        optionsRef.current?.onEnd?.({ x, y, start, moved, cancelled });
      };

      // Capture phase, so a `stopPropagation` on the way can't hide the release.
      view.addEventListener("pointermove", handleMove, true);
      view.addEventListener("pointerup", handleUp, true);
      view.addEventListener("pointercancel", handleCancel, true);
      dragRef.current = { pointerId, stop, end };
      setDragging(true);
    },
    [optionsRef]
  );

  useEffect(() => {
    if (!enabled) dragRef.current?.end(true);
  }, [enabled]);

  useEffect(() => () => dragRef.current?.stop(), []);

  const [handlers] = useState(() => ({ onPointerDown }));

  return { dragging, handlers };
};
