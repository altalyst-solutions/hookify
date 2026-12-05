import type { Fixtures } from "./types.ts";

/** Samples for the detectors of storage, previous values and mounted flags, by pattern. */
export const STATE_FIXTURES: Record<string, Fixtures> = {
  "storage-mirrored-state": {
    positive: [
      {
        name: "state read from storage and written back in an effect",
        code: `
          const Settings = () => {
            const [theme, setTheme] = useState(() =>
              JSON.parse(localStorage.getItem("theme") ?? '"light"')
            );
            useEffect(() => {
              localStorage.setItem("theme", JSON.stringify(theme));
            }, [theme]);
            return null;
          };`,
        expected: [["storage-mirrored-state", "usePersistedState", "high"]],
      },
      {
        name: "state read in one effect and written in another",
        code: `
          function Draft() {
            const [text, setText] = useState("");
            useEffect(() => {
              setText(window.sessionStorage.getItem("draft") ?? "");
            }, []);
            useEffect(() => {
              window.sessionStorage.setItem("draft", text);
            }, [text]);
            return null;
          }`,
        expected: [["storage-mirrored-state", "usePersistedState", "high"]],
      },
      {
        name: "state written to storage with the read somewhere else",
        code: `
          const Counter = () => {
            const [count, setCount] = useState(readCount());
            useEffect(() => {
              localStorage.setItem("count", String(count));
            }, [count]);
            return null;
          };`,
        expected: [["storage-mirrored-state", "usePersistedState", "medium"]],
      },
    ],
    negative: [
      {
        name: "a read that initializes state and is never written back",
        code: `
          const Banner = () => {
            const [dismissed] = useState(() => localStorage.getItem("banner") === "1");
            return dismissed ? null : "banner";
          };`,
      },
      {
        name: "a write that doesn't depend on state",
        code: `
          const Visit = () => {
            const [count, setCount] = useState(0);
            useEffect(() => {
              localStorage.setItem("visited", "1");
            }, []);
            return null;
          };`,
      },
      {
        name: "a write in a component with no state",
        code: `
          const Visit = ({ value }) => {
            useEffect(() => {
              localStorage.setItem("value", value);
            }, [value]);
            return null;
          };`,
      },
      {
        name: "another object with the same method",
        code: `
          const Cache = () => {
            const [value, setValue] = useState(0);
            useEffect(() => {
              cache.setItem("value", value);
            }, [value]);
            return null;
          };`,
      },
    ],
  },
  "previous-value-ref": {
    positive: [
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
        expected: [["previous-value-ref", "usePrevious", "high"]],
      },
      {
        name: "an arrow effect that stores a prop",
        code: `
          const Counter = ({ count }) => {
            const previous = useRef(count);
            useEffect(() => (previous.current = count), [count]);
            return <p>{count > previous.current ? "up" : "down"}</p>;
          };`,
        expected: [["previous-value-ref", "usePrevious", "high"]],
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
        expected: [["previous-value-ref", "usePrevious", "medium"]],
      },
    ],
    negative: [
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
    ],
  },
  "mounted-ref": {
    positive: [
      {
        name: "a ref set to true and back to false",
        code: `
          const Widget = () => {
            const mounted = useRef(false);
            useEffect(() => {
              mounted.current = true;
              return () => {
                mounted.current = false;
              };
            }, []);
            return null;
          };`,
        expected: [["mounted-ref", "useMounted", "high"]],
      },
      {
        name: "a ref that starts true and is cleared on unmount",
        code: `
          const Widget = () => {
            const isMounted = useRef(true);
            useEffect(() => () => {
              isMounted.current = false;
            }, []);
            return null;
          };`,
        expected: [["mounted-ref", "useMounted", "medium"]],
      },
    ],
    negative: [
      {
        name: "a ref that skips the first run of an effect",
        code: `
          const Widget = ({ value }) => {
            const first = useRef(true);
            useEffect(() => {
              if (first.current) {
                first.current = false;
                return;
              }
              save(value);
            }, [value]);
            return null;
          };`,
      },
      {
        name: "a ref set to true that is never cleared",
        code: `
          const Widget = () => {
            const ready = useRef(false);
            useEffect(() => {
              ready.current = true;
            }, []);
            return null;
          };`,
      },
      {
        name: "a ref that starts false and is only cleared",
        code: `
          const Widget = () => {
            const flag = useRef(false);
            useEffect(() => () => {
              flag.current = false;
            }, []);
            return null;
          };`,
      },
    ],
  },
};
