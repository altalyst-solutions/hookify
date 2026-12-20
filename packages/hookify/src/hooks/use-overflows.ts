import type { RefObject } from "react";
import { useCallback, useEffect, useState } from "react";

/** The direction in which {@link useOverflows} looks for overflow. */
export type UseOverflowsAxis = "vertical" | "horizontal" | "both";

/** Options for {@link useOverflows}. */
export interface UseOverflowsOptions<T extends Element = HTMLElement> {
  /**
   * Which direction to check.
   *
   * - `"vertical"` (default): the content is taller than the element.
   * - `"horizontal"`: the content is wider than the element.
   * - `"both"`: either of the two.
   */
  axis?: UseOverflowsAxis;
  /**
   * Whether to measure. While `false` nothing is observed and `overflows`
   * keeps the answer from the last measurement, so an element that is open to
   * its full height, which cannot overflow, still reports what it did when it
   * was collapsed. Default is `true`.
   */
  enabled?: boolean;
  /**
   * An element, or a ref to one, to measure instead of the returned `ref`. Use
   * it when you already hold a ref to the element. A ref is read when the
   * effect runs, so one attached in the same commit works, but swapping
   * `ref.current` later does not re-measure. A `null` target measures nothing.
   * When it is set, the returned `ref` has no effect. Default is the element
   * the returned `ref` is attached to.
   */
  target?: T | RefObject<T | null> | null;
}

/** The object returned by {@link useOverflows}. */
export interface UseOverflowsResult<T extends Element> {
  /** Attach this to the element you want to measure, as its `ref`. */
  ref: (element: T | null) => void;
  /**
   * Whether the element's content is larger than the element, in the checked
   * direction, as of the last measurement. `false` on the server, until the
   * element is attached, and after it is removed.
   */
  overflows: boolean;
}

/**
 * How many pixels the content may exceed the element by before it counts as
 * overflow. `scrollHeight` and `scrollWidth` are rounded to whole pixels, so
 * an element that fits exactly can report one pixel too many.
 */
const TOLERANCE_PX = 1;

/**
 * Whether an element's content is larger than the element.
 *
 * @param element - The element to measure.
 * @param axis - The direction to check.
 * @returns `true` when the content overflows in that direction.
 */
const measure = (element: Element, axis: UseOverflowsAxis): boolean => {
  const vertical = element.scrollHeight > element.clientHeight + TOLERANCE_PX;
  const horizontal = element.scrollWidth > element.clientWidth + TOLERANCE_PX;

  if (axis === "vertical") return vertical;
  if (axis === "horizontal") return horizontal;
  return vertical || horizontal;
};

/**
 * Picks the element to measure.
 *
 * @param target - The `target` option.
 * @param element - The element the returned `ref` is attached to.
 * @returns The target if one was given, resolving a ref to its element, and
 * otherwise the attached element.
 */
const resolveWatched = <T extends Element>(
  target: T | RefObject<T | null> | null | undefined,
  element: T | null
): Element | null => {
  if (target === undefined) return element;
  return target !== null && "current" in target ? target.current : target;
};

/**
 * Tells whether an element's content is larger than the element itself.
 *
 * This is how a collapsed block, such as text clamped to three lines or a card
 * with a fixed height, knows whether anything is hidden, so a "Show more"
 * button can appear only when it would do something. It compares the
 * element's `scrollHeight` and `scrollWidth` with its `clientHeight` and
 * `clientWidth`, with a one pixel tolerance for rounding.
 *
 * It measures when the element is attached and again whenever the element is
 * resized or its content changes (a `ResizeObserver` on the element, and a
 * `MutationObserver` for added, removed or edited children and text). The
 * second observer matters because a clamped element keeps its size when its
 * text changes, so the resize observer alone would miss the change. A change
 * that comes only from a style or an image loading inside it, without the
 * element or its content changing, is not seen.
 *
 * The returned `ref` is a callback ref with a stable identity. On the server,
 * and where `ResizeObserver` is unavailable, `overflows` is `false`. Everything
 * is disconnected on unmount and when `enabled` turns `false`. To read the
 * element's size, use `useElementSize`.
 *
 * @typeParam T - The type of element the ref is attached to.
 * @param options - See {@link UseOverflowsOptions | UseOverflowsOptions}.
 * @returns The `ref` to attach to the element and whether its content overflows.
 *
 * @example
 * ```tsx
 * const Note = ({ text }: { text: string }) => {
 *   const [expanded, setExpanded] = useState(false);
 *   // Stop measuring once the note is open: it cannot overflow its full
 *   // height, and the last answer is kept for the "Show less" button.
 *   const { ref, overflows } = useOverflows<HTMLParagraphElement>({
 *     enabled: !expanded,
 *   });
 *
 *   return (
 *     <>
 *       <p ref={ref} className={expanded ? undefined : "clamp-3"}>
 *         {text}
 *       </p>
 *       {overflows && (
 *         <button onClick={() => setExpanded((open) => !open)}>
 *           {expanded ? "Show less" : "Show more"}
 *         </button>
 *       )}
 *     </>
 *   );
 * };
 * ```
 *
 * @example
 * ```tsx
 * // A row of tags that scrolls sideways when it does not fit
 * const { ref, overflows } = useOverflows<HTMLUListElement>({
 *   axis: "horizontal",
 * });
 * ```
 *
 * @see {@link https://developer.mozilla.org/en-US/docs/Web/API/Element/scrollHeight | scrollHeight}
 *
 * For a live, editable example, see the [useOverflows docs page](https://altalyst-solutions.github.io/hookify/hooks/use-overflows).
 */
export const useOverflows = <T extends Element = HTMLElement>(
  options?: UseOverflowsOptions<T>
): UseOverflowsResult<T> => {
  const axis = options?.axis ?? "vertical";
  const enabled = options?.enabled ?? true;
  const target = options?.target;

  /** The element the returned `ref` is attached to, in state so attaching or detaching re-runs the effect. */
  const [element, setElement] = useState<T | null>(null);
  const [overflows, setOverflows] = useState(false);

  // Clears the answer when the measured element is replaced or removed. This
  // is separate from the measuring effect, which keeps the last answer while
  // `enabled` is `false`.
  useEffect(() => {
    if (!resolveWatched(target, element)) return;
    return () => setOverflows(false);
  }, [element, target]);

  useEffect(() => {
    const watched = resolveWatched(target, element);
    if (!watched || !enabled) return;

    const update = () => setOverflows(measure(watched, axis));
    update();

    const resizeObserver =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);
    resizeObserver?.observe(watched);

    // A clamped element keeps its size when its content changes, so a resize
    // observer alone would not notice new or edited text.
    const mutationObserver =
      typeof MutationObserver === "undefined"
        ? null
        : new MutationObserver(update);
    mutationObserver?.observe(watched, {
      childList: true,
      subtree: true,
      characterData: true,
    });

    return () => {
      resizeObserver?.disconnect();
      mutationObserver?.disconnect();
    };
  }, [element, target, enabled, axis]);

  const ref = useCallback((node: T | null) => setElement(node), []);

  return { ref, overflows };
};
