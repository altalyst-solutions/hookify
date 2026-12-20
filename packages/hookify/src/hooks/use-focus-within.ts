import type { RefObject } from "react";
import { useCallback, useEffect, useState } from "react";

import { useLatest } from "./use-latest";

/** Options for {@link useFocusWithin}. */
export interface UseFocusWithinOptions<T extends Element = HTMLElement> {
  /**
   * An element, or a ref to one, to watch instead of the returned `ref`. Use it
   * when you already hold a ref, for example one shared with `useOutsideClick`.
   * A ref is read when the effect runs, so one attached in the same commit
   * works, but swapping `ref.current` later does not re-subscribe. A `null`
   * target watches nothing. When it is set, the returned `ref` has no effect.
   * Default is the element the returned `ref` is attached to.
   */
  target?: T | RefObject<T | null> | null;
  /**
   * Whether to track focus. While `false` nothing is listened for and `focused`
   * is `false`. Default is `true`.
   */
  enabled?: boolean;
  /**
   * Called whenever `focused` changes, including when focus is already inside
   * the element as it is attached. It is not called when the hook is disabled
   * or the element is removed while focused. The latest callback is always
   * used.
   */
  onFocusChange?: (focused: boolean) => void;
}

/** The object returned by {@link useFocusWithin}. */
export interface UseFocusWithinResult<T extends Element> {
  /** Attach this to the element you want to watch, as its `ref`. */
  ref: (element: T | null) => void;
  /**
   * Whether focus is on the element or on any of its descendants. `false` on
   * the server, until the element is attached, while disabled and after the
   * element is removed.
   */
  focused: boolean;
}

/**
 * Tells whether focus is on an element or anywhere inside it.
 *
 * Moving focus from one descendant to another does not count as leaving, so
 * `focused` stays `true`. This is the behavior of the CSS `:focus-within`
 * selector, for when the result is needed in JavaScript, for example to show a
 * toolbar only while the user is working in a form or editor.
 *
 * The hook listens for `focusin` and `focusout`, so it needs no handlers on
 * the element. If focus is already inside the element when it is attached, for
 * example through `autoFocus`, `focused` is `true` from the first effect. If
 * the element is removed while it has focus, browsers do not send a
 * `focusout`, so the hook resets `focused` to `false` itself. When the window
 * loses focus, `focused` becomes `false`, and it becomes `true` again when the
 * window regains focus with the element still active.
 *
 * By default you attach the returned `ref`. To watch an element you already
 * have, or a ref you share with another hook, pass it as `target`.
 *
 * Callback ref identity is stable, and the hook adds no work to the server
 * render. To react to a focus change without rendering, use `onFocusChange`.
 * To detect clicks outside an element, use `useOutsideClick`.
 *
 * @typeParam T - The type of element the ref is attached to.
 * @param options - See {@link UseFocusWithinOptions | UseFocusWithinOptions}.
 * @returns The `ref` to attach to the element and whether focus is inside it.
 *
 * @example
 * ```tsx
 * const Editor = () => {
 *   const { ref, focused } = useFocusWithin<HTMLDivElement>();
 *
 *   return (
 *     <div ref={ref}>
 *       {focused && <Toolbar />}
 *       <textarea />
 *     </div>
 *   );
 * };
 * ```
 *
 * @example
 * ```tsx
 * const Field = ({ onSave }: { onSave: () => void }) => {
 *   // Save when focus leaves the whole group, not between its inputs.
 *   const { ref } = useFocusWithin<HTMLFieldSetElement>({
 *     onFocusChange: (focused) => {
 *       if (!focused) onSave();
 *     },
 *   });
 *
 *   return (
 *     <fieldset ref={ref}>
 *       <input name="street" />
 *       <input name="city" />
 *     </fieldset>
 *   );
 * };
 * ```
 *
 * @example
 * ```tsx
 * const panelRef = useRef<HTMLDivElement>(null);
 * useOutsideClick(panelRef, close);
 * const { focused } = useFocusWithin({ target: panelRef });
 *
 * return <div ref={panelRef}>{focused ? "Editing" : "Idle"}</div>;
 * ```
 *
 * @see {@link https://developer.mozilla.org/en-US/docs/Web/API/Element/focusin_event | focusin event}
 * @see {@link https://developer.mozilla.org/en-US/docs/Web/CSS/:focus-within | :focus-within}
 *
 * For a live, editable example, see the [useFocusWithin docs page](https://altalyst-solutions.github.io/hookify/hooks/use-focus-within).
 */
export const useFocusWithin = <T extends Element = HTMLElement>(
  options?: UseFocusWithinOptions<T>
): UseFocusWithinResult<T> => {
  const enabled = options?.enabled ?? true;
  const target = options?.target;
  const onFocusChangeRef = useLatest(options?.onFocusChange);

  /** The element the returned `ref` is attached to, in state so attaching or detaching re-runs the effect. */
  const [element, setElement] = useState<T | null>(null);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    const watched =
      target === undefined
        ? element
        : target !== null && "current" in target
          ? target.current
          : target;
    if (!watched || !enabled) return;

    /** The last value reported, so repeated events don't re-render or call back. */
    let current = false;

    const update = (next: boolean) => {
      if (next === current) return;
      current = next;
      setFocused(next);
      onFocusChangeRef.current?.(next);
    };

    const handleFocusIn = () => update(true);
    const handleFocusOut = (event: FocusEvent) => {
      // `relatedTarget` is where focus goes. It is `null` when focus leaves the
      // page, which also counts as leaving the element.
      if (!watched.contains(event.relatedTarget as Node | null)) update(false);
    };

    watched.addEventListener("focusin", handleFocusIn);
    watched.addEventListener("focusout", handleFocusOut as EventListener);
    update(watched.contains(watched.ownerDocument.activeElement));

    return () => {
      watched.removeEventListener("focusin", handleFocusIn);
      watched.removeEventListener("focusout", handleFocusOut as EventListener);
      // No `focusout` fires when the element is removed or the hook is
      // disabled, so clear the state here.
      setFocused(false);
    };
  }, [element, target, enabled, onFocusChangeRef]);

  const ref = useCallback((node: T | null) => setElement(node), []);

  return { ref, focused };
};
