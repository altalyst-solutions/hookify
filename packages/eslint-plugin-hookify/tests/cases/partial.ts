import type { RuleTester } from "eslint";

import { suggests } from "./helpers.ts";

/** Partial replacements and flags that reset themselves: code the rule must leave alone. */
/** Partial replacements and flags that reset themselves: code the rule must report. */
export const INVALID_PARTIAL: RuleTester.InvalidTestCase[] = [
  // Partial replacements and flags that reset themselves.
  {
    name: "an effect that also calls the handler once up front",
    code: `
        useEffect(() => {
          onResize();
          window.addEventListener("resize", onResize);
          return () => window.removeEventListener("resize", onResize);
        }, []);`,
    errors: [
      { message: /also does other work.*\/hooks\/use-event-listener\.$/ },
    ],
  },
  {
    name: "an effect that does nothing but add and remove the listener",
    code: `
        useEffect(() => {
          if (!enabled) return;
          const onKey = () => close();
          window.addEventListener("keydown", onKey);
          return () => window.removeEventListener("keydown", onKey);
        }, [enabled]);`,
    errors: [{ message: /^(?!.*other work).*\/hooks\/use-event-listener\.$/ }],
  },
  {
    name: "a flag that resets itself after a delay",
    code: `
        const Copy = () => {
          const onCopy = () => {
            setCopied(true);
            clearTimeout(timer.current);
            timer.current = setTimeout(() => setCopied(false), 2000);
          };
          return null;
        };`,
    errors: [suggests("use-timeout", 3)],
  },
];
