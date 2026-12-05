import type { RuleTester } from "eslint";

import { suggests } from "./helpers.ts";

/** matchMedia: code the rule must leave alone. */
export const VALID_MATCH_MEDIA: RuleTester.ValidTestCase[] = [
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
];

/** matchMedia: code the rule must report. */
export const INVALID_MATCH_MEDIA: RuleTester.InvalidTestCase[] = [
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
];
