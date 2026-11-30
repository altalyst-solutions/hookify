/**
 * The hookify hooks that take a dependency array like `useEffect` does, as a
 * regular expression source that `react-hooks/exhaustive-deps` accepts.
 *
 * It is anchored so it can't match a project's own hooks with a longer name,
 * such as `useEffectAfterMountOnce`. A test checks it against the library, so
 * a new hook with a dependency array can't be left out.
 */
export const ADDITIONAL_EFFECT_HOOKS =
  "^(useEffectAfterMount|useIsomorphicLayoutEffect)$";
