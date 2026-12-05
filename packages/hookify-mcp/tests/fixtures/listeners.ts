import type { Fixtures } from "./types.ts";

/** Samples for the detectors of event listeners and media queries, by pattern. */
export const LISTENERS_FIXTURES: Record<string, Fixtures> = {
  "event-listener-in-effect": {
    positive: [
      {
        name: "a listener added and removed with optional chaining",
        code: `
          useEffect(() => {
            const query = getQuery();
            query?.addEventListener("change", onChange);
            return () => {
              query?.removeEventListener("change", onChange);
            };
          }, []);`,
        expected: [["event-listener-in-effect", "useEventListener", "high"]],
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
        expected: [["event-listener-in-effect", "useEventListener", "high"]],
      },
      {
        name: "a window listener removed in the cleanup",
        code: `
          useEffect(() => {
            const onResize = () => setWidth(window.innerWidth);
            window.addEventListener("resize", onResize);
            return () => window.removeEventListener("resize", onResize);
          }, []);`,
        expected: [["event-listener-in-effect", "useEventListener", "high"]],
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
        expected: [["event-listener-in-effect", "useEventListener", "high"]],
      },
      {
        name: "a listener that is never removed",
        code: `
          useEffect(() => {
            document.addEventListener("keydown", onKey);
          }, []);`,
        expected: [["event-listener-in-effect", "useEventListener", "medium"]],
      },
      {
        name: "a layout effect through React",
        code: `
          React.useLayoutEffect(() => {
            window.addEventListener("scroll", onScroll);
            return () => window.removeEventListener("scroll", onScroll);
          });`,
        expected: [["event-listener-in-effect", "useEventListener", "high"]],
      },
    ],
    negative: [
      {
        name: "a socket the effect creates itself",
        code: `
          useEffect(() => {
            const socket = new WebSocket(url);
            socket.addEventListener("message", onMessage);
            return () => socket.close();
          }, [url]);`,
      },
      {
        name: "an element the effect creates itself",
        code: `
          useEffect(() => {
            const script = document.createElement("script");
            script.addEventListener("load", onLoad);
            document.body.append(script);
          }, []);`,
      },
      {
        name: "a listener added outside an effect",
        code: `
          const subscribe = () => window.addEventListener("resize", onResize);
          window.addEventListener("online", onOnline);`,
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
        code: `
          const useEffect = (fn) => fn;
          useEffect("not a function");`,
      },
    ],
  },
  "match-media-listener": {
    positive: [
      {
        name: "a query list with a change listener in an effect",
        code: `
          useEffect(() => {
            const query = window.matchMedia("(min-width: 600px)");
            const onChange = () => setWide(query.matches);
            query.addEventListener("change", onChange);
            return () => query.removeEventListener("change", onChange);
          }, []);`,
        expected: [["match-media-listener", "useMediaQuery", "high"]],
      },
      {
        name: "the deprecated addListener, called on the result",
        code: `
          useEffect(() => {
            matchMedia("(prefers-color-scheme: dark)").addListener(onChange);
          }, []);`,
        expected: [["match-media-listener", "useMediaQuery", "high"]],
      },
      {
        name: "onchange",
        code: `
          const query = window.matchMedia("(max-width: 400px)");
          query.onchange = (event) => setNarrow(event.matches);`,
        expected: [["match-media-listener", "useMediaQuery", "high"]],
      },
      {
        name: "a query kept in a ref, which isn't also an event listener",
        code: `
          useEffect(() => {
            media.current = window.matchMedia("(prefers-color-scheme: dark)");
            const listener = (event) => setDark(event.matches);
            media.current.addEventListener("change", listener);
            return () => media.current?.removeEventListener("change", listener);
          }, []);`,
        expected: [["match-media-listener", "useMediaQuery", "high"]],
      },
    ],
    negative: [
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
        code: `
          const [wide] = useState(() => window.matchMedia("(min-width: 600px)").matches);`,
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
    ],
  },
};
