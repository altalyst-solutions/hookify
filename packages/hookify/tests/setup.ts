import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach, vi } from "vitest";

/**
 * Whether a `console.error` call is React 18's warning that `useLayoutEffect`
 * does nothing on the server.
 *
 * The specs run in jsdom, where `window` exists, so `useIsomorphicLayoutEffect`
 * is `useLayoutEffect` and the server-render specs (`renderToString`) trigger
 * the warning. A real server has no `window`, where the hook is `useEffect` and
 * nothing is printed. React 19 no longer warns. Hooks may not import
 * `useLayoutEffect` directly (an ESLint rule enforces it), so a real
 * occurrence in a hook can't hide behind this filter.
 *
 * @param args - The arguments of the `console.error` call.
 * @returns `true` for that warning.
 */
const isServerLayoutEffectWarning = (args: unknown[]): boolean =>
  typeof args[0] === "string" &&
  args[0].includes("useLayoutEffect does nothing on the server");

beforeEach(() => {
  vi.useFakeTimers();
  // Read it here, not when the file loads: Vitest wraps the console for each
  // test, and the wrapper from load time would print nowhere.
  const consoleError = console.error;
  vi.spyOn(console, "error").mockImplementation((...args: unknown[]) => {
    if (!isServerLayoutEffectWarning(args)) consoleError(...args);
  });
});

afterEach(() => {
  vi.useRealTimers();
  cleanup();
});
