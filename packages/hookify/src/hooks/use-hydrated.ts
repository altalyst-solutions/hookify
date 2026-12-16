import { useSyncExternalStore } from "react";

/**
 * Subscribes to nothing. The value never changes after hydration, so there is
 * nothing to listen for; the store only lets the server and the browser
 * return different values.
 *
 * @returns A function that unsubscribes, which does nothing.
 */
const subscribe = (): (() => void) => () => undefined;

/**
 * Gets the browser snapshot.
 *
 * @returns Always `true`.
 */
const getSnapshot = (): boolean => true;

/**
 * Gets the snapshot used on the server and while the browser hydrates the
 * server markup.
 *
 * @returns Always `false`.
 */
const getServerSnapshot = (): boolean => false;

/**
 * Tells a component whether the page is live in the browser.
 *
 * The value is `false` while rendering on the server and during hydration, so
 * the first client render matches the server markup. It becomes `true` right
 * after hydration. A component that is rendered only on the client, such as
 * one mounted after a client-side navigation, gets `true` on its first
 * render. That is the difference from the common `useState` + `useEffect`
 * version, which always renders `false` first and then renders again.
 *
 * Use it to leave out markup that needs a script until the page is live, or to
 * switch to a value that only the browser knows. To run code once after
 * mount, or to check inside a callback whether the component is still
 * mounted, use `useMounted` instead.
 *
 * The hook has no options. The returned value never goes back to `false` after
 * hydration and there is nothing to clean up.
 *
 * @returns `false` on the server and during hydration, `true` afterwards.
 *
 * @example
 * ```tsx
 * const CopyButton = ({ text }: { text: string }) => {
 *   const hydrated = useHydrated();
 *
 *   // Without a script the button does nothing, so leave it out of the
 *   // server markup and show it once the page is live.
 *   if (!hydrated) {
 *     return null;
 *   }
 *   return (
 *     <button onClick={() => navigator.clipboard.writeText(text)}>Copy</button>
 *   );
 * };
 * ```
 *
 * @example
 * ```tsx
 * const Timezone = () => {
 *   const hydrated = useHydrated();
 *
 *   // The server does not know the visitor's time zone.
 *   return (
 *     <span>
 *       {hydrated ? Intl.DateTimeFormat().resolvedOptions().timeZone : "UTC"}
 *     </span>
 *   );
 * };
 * ```
 *
 * @see {@link https://react.dev/reference/react/useSyncExternalStore#adding-support-for-server-rendering | useSyncExternalStore: adding support for server rendering}
 *
 * For a live, editable example, see the [useHydrated docs page](https://altalyst-solutions.github.io/hookify/hooks/use-hydrated).
 */
export const useHydrated = (): boolean =>
  useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
