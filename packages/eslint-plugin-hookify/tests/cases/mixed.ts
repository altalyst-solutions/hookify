import type { RuleTester } from "eslint";

import { suggests } from "./helpers.ts";

/** Several patterns in one file: code the rule must leave alone. */
/** Several patterns in one file: code the rule must report. */
export const INVALID_MIXED: RuleTester.InvalidTestCase[] = [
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
];
