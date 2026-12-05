import type { Fixtures } from "./types.ts";

/** Samples for the detectors of timers, debouncing and throttling, by pattern. */
export const TIMING_FIXTURES: Record<string, Fixtures> = {
  "interval-in-effect": {
    positive: [
      {
        name: "an interval cleared in the cleanup",
        code: `
          useEffect(() => {
            const id = setInterval(() => setSeconds((s) => s + 1), 1000);
            return () => clearInterval(id);
          }, []);`,
        expected: [["interval-in-effect", "useInterval", "high"]],
      },
      {
        name: "window.setInterval with a returned named cleanup",
        code: `
          useEffect(() => {
            const id = window.setInterval(poll, 5000);
            function stop() { window.clearInterval(id); }
            return stop;
          }, [poll]);`,
        expected: [["interval-in-effect", "useInterval", "high"]],
      },
      {
        name: "an interval that is never cleared",
        code: `
          useEffect(() => {
            setInterval(tick, 1000);
          }, []);`,
        expected: [["interval-in-effect", "useInterval", "medium"]],
      },
    ],
    negative: [
      {
        name: "an interval started from an event handler",
        code: `
          const start = () => { timer.current = setInterval(tick, 1000); };`,
      },
      {
        name: "a timeout in an effect",
        code: `
          useEffect(() => {
            const id = setTimeout(done, 1000);
            return () => clearTimeout(id);
          }, []);`,
      },
      {
        name: "setInterval on another object",
        code: `
          useEffect(() => {
            const id = timers.setInterval(tick, 1000);
            return () => timers.clearInterval(id);
          }, []);`,
      },
    ],
  },
  "debounced-value-in-effect": {
    positive: [
      {
        name: "a value copied to state after a delay",
        code: `
          useEffect(() => {
            const timer = setTimeout(() => setDebounced(query), 300);
            return () => clearTimeout(timer);
          }, [query]);`,
        expected: [["debounced-value-in-effect", "useDebouncedValue", "high"]],
      },
      {
        name: "a request sent after a delay",
        code: `
          useEffect(() => {
            const timer = setTimeout(() => search(query), 300);
            return () => clearTimeout(timer);
          }, [query]);`,
        expected: [
          ["debounced-value-in-effect", "useDebouncedValue", "medium"],
        ],
      },
    ],
    negative: [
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
    ],
  },
  "debounced-callback": {
    positive: [
      {
        name: "a timer kept in a ref",
        code: `
          const Search = () => {
            const timer = useRef();
            const onChange = (event) => {
              clearTimeout(timer.current);
              timer.current = setTimeout(() => search(event.target.value), 300);
            };
            return null;
          };`,
        expected: [["debounced-callback", "useDebouncedCallback", "high"]],
      },
      {
        name: "a debounce utility",
        code: `
          export const debounce = (fn, delay) => {
            let timer;
            return (...args) => {
              clearTimeout(timer);
              timer = setTimeout(() => fn(...args), delay);
            };
          };`,
        expected: [["debounced-callback", "useDebouncedCallback", "high"]],
      },
      {
        name: "a flag that resets itself after a delay",
        code: `
          const Copy = () => {
            const timer = useRef();
            const onCopy = () => {
              setCopied(true);
              clearTimeout(timer.current);
              timer.current = setTimeout(() => setCopied(false), 2000);
            };
            return null;
          };`,
        expected: [["timeout-flag-reset", "useTimeout", "medium"]],
      },
      {
        name: "a delayed call that sets state from the latest value",
        code: `
          const Search = () => {
            const timer = useRef();
            const onChange = (event) => {
              clearTimeout(timer.current);
              timer.current = setTimeout(() => setQuery(event.target.value), 300);
            };
            return null;
          };`,
        expected: [["debounced-callback", "useDebouncedCallback", "high"]],
      },
    ],
    negative: [
      {
        name: "a timer cleared in an effect cleanup",
        code: `
          useEffect(() => {
            const timer = setTimeout(done, 1000);
            return () => clearTimeout(timer);
          }, []);`,
      },
      {
        name: "a timer that is never cleared first",
        code: `
          const later = () => {
            timer = setTimeout(done, 1000);
          };`,
      },
      {
        name: "a timer cleared in a different function than the one that starts it",
        code: `
          const start = () => { timer = setTimeout(done, 1000); };
          const stop = () => { clearTimeout(timer); };`,
      },
      {
        name: "a timer cleared after it is started",
        code: `
          const restart = () => {
            timer = setTimeout(done, 1000);
            clearTimeout(timer);
          };`,
      },
    ],
  },
  "throttled-callback": {
    positive: [
      {
        name: "the time of the last call kept in a ref",
        code: `
          const Scroll = () => {
            const last = useRef(0);
            const onScroll = () => {
              const now = Date.now();
              if (now - last.current >= 100) {
                last.current = now;
                update();
              }
            };
            return null;
          };`,
        expected: [["throttled-callback", "useRateLimitedCallback", "medium"]],
      },
      {
        name: "a throttle utility",
        code: `
          export const throttle = (fn, wait) => {
            let lastCall = 0;
            return (...args) => {
              if (Date.now() - lastCall < wait) return;
              lastCall = Date.now();
              fn(...args);
            };
          };`,
        expected: [["throttled-callback", "useRateLimitedCallback", "medium"]],
      },
    ],
    negative: [
      {
        name: "a timeout loop that measures elapsed time",
        code: `
          const waitFor = async (check, timeout) => {
            const start = Date.now();
            while (Date.now() - start < timeout) {
              if (await check()) return true;
            }
            return false;
          };`,
      },
      {
        name: "reading the clock without comparing it",
        code: `
          const stamp = () => {
            last.current = Date.now();
          };`,
      },
      {
        name: "comparing times without recording the last call",
        code: `
          const expired = (start) => Date.now() - start > 1000;`,
      },
    ],
  },
};
