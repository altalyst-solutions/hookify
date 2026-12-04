import tsParser from "@typescript-eslint/parser";
import { RuleTester } from "eslint";
import { describe, it } from "vitest";

import { preferHookify } from "../src/rules/prefer-hookify.ts";

RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;

/** Parses TypeScript with JSX, which is how most React code is written. */
const tester = new RuleTester({
  languageOptions: {
    parser: tsParser,
    parserOptions: { ecmaFeatures: { jsx: true } },
  },
});

/**
 * Builds the error the rule reports when it suggests a hook. The message ends
 * with the hook's docs page, which names the hook without repeating the
 * reason's text.
 *
 * @param slug - The hook's docs page, such as `use-event-listener`.
 * @param line - The line the report starts on, to check where it points.
 * @returns A RuleTester error.
 */
const suggests = (slug: string, line?: number) => ({
  message: new RegExp(`/hooks/${slug}\\.$`),
  ...(line === undefined ? {} : { line }),
});

tester.run("prefer-hookify", preferHookify, {
  valid: [
    // Code that already uses the hooks.
    {
      name: "code that uses the hooks instead",
      code: `
        import {
          useDebouncedValue,
          useEventListener,
          useIntersectionObserver,
          useMediaQuery,
          usePrevious,
        } from "@altalyst/hookify";

        export const Panel = ({ query }) => {
          const debounced = useDebouncedValue(query, 300);
          const previous = usePrevious(query);
          const wide = useMediaQuery("(min-width: 600px)");
          const { ref, isIntersecting } = useIntersectionObserver();
          useEventListener("resize", onResize);
          return <p ref={ref}>{debounced}{previous}{String(wide)}{String(isIntersecting)}</p>;
        };`,
    },
    { name: "an empty file", code: `` },

    // Event listeners.
    {
      name: "a socket the effect creates itself",
      code: `
        useEffect(() => {
          const socket = new WebSocket(url);
          socket.addEventListener("message", onMessage);
          return () => {
            socket.removeEventListener("message", onMessage);
            socket.close();
          };
        }, [url]);`,
    },
    {
      name: "an element the effect creates itself",
      code: `
        useEffect(() => {
          const script = document.createElement("script");
          script.addEventListener("load", onLoad);
          script.removeEventListener("error", onError);
          document.body.append(script);
        }, []);`,
    },
    {
      name: "a listener that is never removed",
      code: `
        useEffect(() => {
          document.addEventListener("keydown", onKey);
        }, []);`,
    },
    {
      name: "a listener added outside an effect",
      code: `
        const subscribe = () => window.addEventListener("resize", onResize);
        window.removeEventListener("online", onOnline);`,
    },
    {
      name: "an effect without listeners",
      code: `
        useEffect(() => {
          document.title = title;
        }, [title]);`,
    },
    {
      name: "a function that only looks like an effect",
      code: `useEffect("not a function");`,
    },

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

    // IntersectionObserver.
    {
      name: "an observer that watches every item",
      code: `
        useEffect(() => {
          const observer = new IntersectionObserver(onChange);
          items.forEach((item) => observer.observe(item));
          return () => observer.disconnect();
        }, [items]);`,
    },
    {
      name: "an observer that watches in a loop",
      code: `
        useEffect(() => {
          const observer = new IntersectionObserver(onChange);
          for (const node of nodes) observer.observe(node);
          return () => observer.disconnect();
        }, [nodes]);`,
    },
    {
      name: "an observer that watches nothing",
      code: `
        useEffect(() => {
          const observer = new IntersectionObserver(onChange);
          return () => observer.disconnect();
        }, []);`,
    },
    {
      name: "an observer that is never disconnected",
      code: `
        useEffect(() => {
          const observer = new IntersectionObserver(onChange);
          observer.observe(node);
        }, []);`,
    },
    {
      name: "an observer created outside an effect",
      code: `
        const observer = new IntersectionObserver(onChange);
        observer.observe(node);`,
    },
    {
      name: "a ResizeObserver, which this rule doesn't cover",
      code: `
        useEffect(() => {
          const observer = new ResizeObserver(onResize);
          observer.observe(node);
          return () => observer.disconnect();
        }, []);`,
    },

    // matchMedia.
    {
      name: "a query kept in a ref that is never subscribed to",
      code: `
        useEffect(() => {
          media.current = window.matchMedia("(min-width: 600px)");
          setWide(media.current.matches);
        }, []);`,
    },
    {
      name: "a one-time read",
      code: `const [wide] = useState(() => window.matchMedia("(min-width: 600px)").matches);`,
    },
    {
      name: "a query list that is stored but not subscribed to",
      code: `
        const query = window.matchMedia("(min-width: 600px)");
        const wide = query.matches;`,
    },
    {
      name: "a listener on something else",
      code: `
        const query = window.matchMedia("(min-width: 600px)");
        other.addEventListener("change", onChange);`,
    },
    {
      name: "a listener for an event a query list never fires",
      code: `
        const query = window.matchMedia("(min-width: 600px)");
        query.addEventListener("scroll", onScroll);`,
    },

    // Previous value.
    {
      name: "a ref that holds the latest callback for timers",
      code: `
        const Poller = ({ onTick }) => {
          const latest = useRef(onTick);
          useEffect(() => {
            latest.current = onTick;
          });
          const handle = () => latest.current();
          return <button onClick={handle} />;
        };`,
    },
    {
      name: "a ref that is only assigned a constant",
      code: `
        const Flag = () => {
          const seen = useRef(false);
          useEffect(() => {
            seen.current = true;
          });
          return <p>{String(seen.current)}</p>;
        };`,
    },
    {
      name: "a ref that is never read while rendering",
      code: `
        const Log = ({ value }) => {
          const last = useRef(value);
          useEffect(() => {
            last.current = value;
          });
          useEffect(() => () => save(last.current), []);
          return null;
        };`,
    },
    {
      name: "an effect that does more than store the value",
      code: `
        const Counter = ({ count }) => {
          const previous = useRef(count);
          useEffect(() => {
            track(count);
            previous.current = count;
          }, [count]);
          return <p>{previous.current}</p>;
        };`,
    },
  ],

  invalid: [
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
      errors: [
        { message: /^(?!.*other work).*\/hooks\/use-event-listener\.$/ },
      ],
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

    // Event listeners.
    {
      name: "a listener added and removed with optional chaining",
      code: `
        useEffect(() => {
          const node = getNode();
          node?.addEventListener("scroll", onScroll);
          return () => {
            node?.removeEventListener("scroll", onScroll);
          };
        }, []);`,
      errors: [suggests("use-event-listener")],
    },
    {
      name: "a listener removed with optional chaining after a plain add",
      code: `
        useEffect(() => {
          ref.current.addEventListener("transitionend", onEnd);
          return () => {
            ref.current?.removeEventListener("transitionend", onEnd);
          };
        }, []);`,
      errors: [suggests("use-event-listener")],
    },
    {
      name: "a window listener removed in the cleanup",
      code: `
        useEffect(() => {
          const onResize = () => setWidth(window.innerWidth);
          window.addEventListener("resize", onResize);
          return () => window.removeEventListener("resize", onResize);
        }, []);`,
      errors: [suggests("use-event-listener", 2)],
    },
    {
      name: "an element read from a ref",
      code: `
        useEffect(() => {
          const node = ref.current;
          if (!node) return;
          node.addEventListener("scroll", onScroll, { passive: true });
          return () => node.removeEventListener("scroll", onScroll);
        }, [onScroll]);`,
      errors: [suggests("use-event-listener")],
    },
    {
      name: "a layout effect through React with a named cleanup",
      code: `
        React.useLayoutEffect(() => {
          document.addEventListener("keydown", onKey);
          function stop() { document.removeEventListener("keydown", onKey); }
          return stop;
        });`,
      errors: [suggests("use-event-listener")],
    },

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

    // IntersectionObserver.
    {
      name: "an observer disconnected in the cleanup",
      code: `
        useEffect(() => {
          const observer = new IntersectionObserver(([entry]) => {
            setVisible(entry.isIntersecting);
          }, { threshold: 0.5 });
          observer.observe(ref.current);
          return () => observer.disconnect();
        }, []);`,
      errors: [suggests("use-intersection-observer", 2)],
    },
    {
      name: "window.IntersectionObserver that is unobserved",
      code: `
        useEffect(() => {
          const observer = new window.IntersectionObserver(onChange);
          observer.observe(node);
          return () => observer.unobserve(node);
        }, []);`,
      errors: [suggests("use-intersection-observer")],
    },

    // matchMedia.
    {
      name: "a query list with a change listener in an effect",
      code: `
        useEffect(() => {
          const query = window.matchMedia("(min-width: 600px)");
          const onChange = () => setWide(query.matches);
          query.addEventListener("change", onChange);
          return () => query.removeEventListener("change", onChange);
        }, []);`,
      errors: [suggests("use-media-query", 3)],
    },
    {
      name: "the deprecated addListener, called on the result",
      code: `
        useEffect(() => {
          matchMedia("(prefers-color-scheme: dark)").addListener(onChange);
        }, []);`,
      errors: [suggests("use-media-query")],
    },
    {
      name: "a change listener called on the result",
      code: `matchMedia("(prefers-color-scheme: dark)").addEventListener("change", onChange);`,
      errors: [suggests("use-media-query")],
    },
    {
      name: "a query kept in a ref is a media query, not an event listener",
      code: `
        useEffect(() => {
          media.current = window.matchMedia("(prefers-color-scheme: dark)");
          const listener = (event) => setDark(event.matches);
          media.current.addEventListener("change", listener);
          return () => media.current?.removeEventListener("change", listener);
        }, []);`,
      errors: [suggests("use-media-query")],
    },
    {
      name: "onchange",
      code: `
        const query = window.matchMedia("(max-width: 400px)");
        query.onchange = (event) => setNarrow(event.matches);`,
      errors: [suggests("use-media-query")],
    },

    // Previous value.
    {
      name: "the classic usePrevious",
      code: `
        const usePrev = (value) => {
          const ref = useRef();
          useEffect(() => {
            ref.current = value;
          });
          return ref.current;
        };`,
      errors: [suggests("use-previous", 4)],
    },
    {
      name: "an arrow effect that stores a prop",
      code: `
        const Counter = ({ count }) => {
          const previous = useRef(count);
          useEffect(() => (previous.current = count), [count]);
          return <p>{count > previous.current ? "up" : "down"}</p>;
        };`,
      errors: [suggests("use-previous")],
    },

    // Several in one file.
    {
      name: "several patterns in one component, each reported once",
      code: `
        const Panel = ({ query }) => {
          const [debounced, setDebounced] = useState(query);
          const previous = useRef();
          useEffect(() => {
            previous.current = query;
          });
          useEffect(() => {
            const timer = setTimeout(() => setDebounced(query), 300);
            return () => clearTimeout(timer);
          }, [query]);
          useEffect(() => {
            window.addEventListener("resize", onResize);
            return () => window.removeEventListener("resize", onResize);
          }, []);
          return <p>{previous.current}</p>;
        };`,
      errors: [
        suggests("use-previous", 5),
        suggests("use-debounced-value", 8),
        suggests("use-event-listener", 12),
      ],
    },
  ],
});
