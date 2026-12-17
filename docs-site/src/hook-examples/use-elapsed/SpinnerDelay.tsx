import { useElapsed } from "@altalyst/hookify";
import { useEffect, useState } from "react";

export const SpinnerDelay = () => {
  const [fetching, setFetching] = useState(false);
  const [duration, setDuration] = useState(150);
  const showSpinner = useElapsed(fetching, 300);

  useEffect(() => {
    if (!fetching) {
      return;
    }
    const timer = setTimeout(() => setFetching(false), duration);
    return () => clearTimeout(timer);
  }, [fetching, duration]);

  return (
    <div>
      <h2>Spinner that doesn&apos;t flash</h2>
      <p>
        <label>
          The request takes{" "}
          <select
            value={duration}
            onChange={(event) => setDuration(Number(event.target.value))}
            disabled={fetching}
          >
            <option value={150}>150 ms</option>
            <option value={1200}>1.2 seconds</option>
          </select>
        </label>{" "}
        <button onClick={() => setFetching(true)} disabled={fetching}>
          Fetch
        </button>
      </p>
      <p>
        {showSpinner
          ? "Spinner showing..."
          : fetching
            ? "Fetching..."
            : "Idle."}
      </p>
      <p style={{ opacity: 0.7 }}>
        The spinner only appears if the request lasts longer than 300 ms.
      </p>
    </div>
  );
};
