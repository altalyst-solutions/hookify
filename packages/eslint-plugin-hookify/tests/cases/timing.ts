import type { RuleTester } from "eslint";

import { suggests } from "./helpers.ts";

/** Debounce and timers: code the rule must leave alone. */
export const VALID_TIMING: RuleTester.ValidTestCase[] = [
  // Debounce in an effect.
  {
    name: "a timer whose delay depends on a condition",
    code: `
        useEffect(() => {
          const timer = setTimeout(
            () => setDelayed(status),
            status === "submitted" ? delay : 0
          );
          return () => clearTimeout(timer);
        }, [delay, status]);`,
  },
  {
    name: "a timer whose delay is a fallback expression",
    code: `
        useEffect(() => {
          const timer = setTimeout(() => setDebounced(query), delay || 0);
          return () => clearTimeout(timer);
        }, [query, delay]);`,
  },
  {
    name: "a message that hides itself",
    code: `
        useEffect(() => {
          const timer = setTimeout(() => setVisible(false), 3000);
          return () => clearTimeout(timer);
        }, [visible]);`,
  },
  {
    name: "a countdown that schedules its own next tick",
    code: `
        useEffect(() => {
          if (remaining <= 0) return;
          const timer = setTimeout(() => setRemaining(remaining - 1), 1000);
          return () => clearTimeout(timer);
        }, [remaining]);`,
  },
  {
    name: "a timer that runs once on mount",
    code: `
        useEffect(() => {
          const timer = setTimeout(() => setReady(initial), 100);
          return () => clearTimeout(timer);
        }, []);`,
  },
  {
    name: "a timer with no cleanup",
    code: `
        useEffect(() => {
          setTimeout(() => setDebounced(query), 300);
        }, [query]);`,
  },
  {
    name: "a delayed call that isn't a state setter",
    code: `
        useEffect(() => {
          const timer = setTimeout(() => search(query), 300);
          return () => clearTimeout(timer);
        }, [query]);`,
  },

  // Debounce in a callback.
  {
    name: "a debounce utility outside any component or hook",
    code: `
        export const debounce = (fn, delay) => {
          let timer;
          return (...args) => {
            clearTimeout(timer);
            timer = setTimeout(() => fn(...args), delay);
          };
        };`,
  },
  {
    name: "a timer started without clearing the last one",
    code: `
        const Panel = () => {
          const later = () => {
            timer.current = setTimeout(done, 1000);
          };
          return null;
        };`,
  },
  {
    name: "a timer cleared in a different function than the one that starts it",
    code: `
        const Panel = () => {
          const start = () => { timer.current = setTimeout(done, 1000); };
          const stop = () => { clearTimeout(timer.current); };
          return null;
        };`,
  },
  {
    name: "a timer cleared after it is started",
    code: `
        const Panel = () => {
          const restart = () => {
            timer.current = setTimeout(done, 1000);
            clearTimeout(timer.current);
          };
          return null;
        };`,
  },
];

/** Debounce and timers: code the rule must report. */
export const INVALID_TIMING: RuleTester.InvalidTestCase[] = [
  // Debounce in an effect.
  {
    name: "a value copied to state after a delay",
    code: `
        useEffect(() => {
          const timer = setTimeout(() => setDebounced(query), 300);
          return () => clearTimeout(timer);
        }, [query]);`,
    errors: [suggests("use-debounced-value", 2)],
  },
  {
    name: "a transformed value copied to state with window.setTimeout",
    code: `
        useEffect(() => {
          const id = window.setTimeout(() => {
            setDebounced(query.trim());
          }, 300);
          return () => window.clearTimeout(id);
        }, [query]);`,
    errors: [suggests("use-debounced-value")],
  },

  // Debounce in a callback.
  {
    name: "a timer kept in a ref, inside a component",
    code: `
        const Search = () => {
          const timer = useRef();
          const onChange = (event) => {
            clearTimeout(timer.current);
            timer.current = setTimeout(() => search(event.target.value), 300);
          };
          return null;
        };`,
    errors: [suggests("use-debounced-callback", 4)],
  },
  {
    name: "a timer in a callback passed to useCallback",
    code: `
        const save = useCallback((value) => {
          clearTimeout(timer.current);
          timer.current = setTimeout(() => persist(value), 500);
        }, []);`,
    errors: [suggests("use-debounced-callback", 2)],
  },
  {
    name: "a debounce written inside a custom hook",
    code: `
        function useSearch() {
          let timer;
          return function (value) {
            clearTimeout(timer);
            timer = setTimeout(() => run(value), 300);
          };
        }`,
    errors: [suggests("use-debounced-callback")],
  },
  {
    name: "a component wrapped in memo",
    code: `
        const Search = memo(() => {
          const onChange = () => {
            clearTimeout(timer.current);
            timer.current = setTimeout(run, 300);
          };
          return null;
        });`,
    errors: [suggests("use-debounced-callback")],
  },
];
