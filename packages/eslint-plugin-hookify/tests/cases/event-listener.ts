import type { RuleTester } from "eslint";

import { suggests } from "./helpers.ts";

/** Event listeners: code the rule must leave alone. */
export const VALID_EVENT_LISTENER: RuleTester.ValidTestCase[] = [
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
];

/** Event listeners: code the rule must report. */
export const INVALID_EVENT_LISTENER: RuleTester.InvalidTestCase[] = [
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
];
