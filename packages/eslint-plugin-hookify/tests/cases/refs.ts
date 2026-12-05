import type { RuleTester } from "eslint";

import { suggests } from "./helpers.ts";

/** Previous value refs: code the rule must leave alone. */
export const VALID_REFS: RuleTester.ValidTestCase[] = [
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
];

/** Previous value refs: code the rule must report. */
export const INVALID_REFS: RuleTester.InvalidTestCase[] = [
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
];
