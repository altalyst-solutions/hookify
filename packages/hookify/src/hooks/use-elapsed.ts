import { useEffect, useState } from "react";

/** The longest delay `setTimeout` supports, in milliseconds. Larger values fire immediately. */
const MAX_TIMEOUT_MS = 2 ** 31 - 1;

/**
 * Says whether something has been going on for a given time, such as a wait
 * with no sign of progress, so the page can say that it is taking longer than
 * it should.
 *
 * The result is `true` once `active` has been `true` for `afterMs`
 * milliseconds without a break. It is `false` again in the same render that
 * `active` becomes `false`, and the count starts from zero each time `active`
 * becomes `true`. Changing `afterMs` while `active` is `true` also starts the
 * count again. It re-renders the component only when the result changes.
 *
 * A value of `0` or less becomes `true` on the next timer tick, not in the
 * render that sets `active`. A value above `2147483647` is capped at that
 * number, about 24.8 days, because the browser would otherwise run the timer
 * at once. The timer is cleared on unmount, and the result is `false` on the
 * server and in the first render.
 *
 * It is a value you render with. To run a function after a delay, use
 * `useTimeout`; to count down a number of seconds, use `useCooldown`; to read
 * the current time, use `useNow`.
 *
 * @param active - Whether the thing is going on now.
 * @param afterMs - How long, in milliseconds, it has to go on before the
 * result is `true`.
 * @returns `true` once `active` has been `true` for `afterMs` milliseconds,
 * and `false` otherwise.
 *
 * @example
 * ```tsx
 * const Results = ({ loading }: { loading: boolean }) => {
 *   const slow = useElapsed(loading, 5000);
 *
 *   if (!loading) {
 *     return <List />;
 *   }
 *   return <p>{slow ? "Still working, this is taking longer than usual." : "Loading..."}</p>;
 * };
 * ```
 *
 * @example
 * ```tsx
 * // Show a spinner only if the request takes longer than 300 ms, so a fast
 * // one doesn't flash it.
 * const showSpinner = useElapsed(isFetching, 300);
 * ```
 *
 * For a live, editable example, see the [useElapsed docs page](https://altalyst-solutions.github.io/hookify/hooks/use-elapsed).
 */
export const useElapsed = (active: boolean, afterMs: number): boolean => {
  /** Whether the timer for the current run of `active` has fired. */
  const [elapsed, setElapsed] = useState(false);

  useEffect(() => {
    if (!active) {
      return;
    }
    const timer = setTimeout(
      () => setElapsed(true),
      Math.min(afterMs, MAX_TIMEOUT_MS)
    );
    return () => {
      clearTimeout(timer);
      setElapsed(false);
    };
  }, [active, afterMs]);

  // `elapsed` is only reset in the cleanup, which runs after the render in
  // which `active` turned false, so `active` is checked here as well.
  return active && elapsed;
};
