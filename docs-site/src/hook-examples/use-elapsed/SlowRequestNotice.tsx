import { useElapsed } from "@altalyst/hookify";
import { useEffect, useState } from "react";

export const SlowRequestNotice = () => {
  const [loading, setLoading] = useState(false);
  const [duration, setDuration] = useState(8000);
  const slow = useElapsed(loading, 3000);

  useEffect(() => {
    if (!loading) {
      return;
    }
    const timer = setTimeout(() => setLoading(false), duration);
    return () => clearTimeout(timer);
  }, [loading, duration]);

  return (
    <div>
      <h2>Slow request notice</h2>
      <p>
        <label>
          The request takes{" "}
          <select
            value={duration}
            onChange={(event) => setDuration(Number(event.target.value))}
            disabled={loading}
          >
            <option value={2000}>2 seconds</option>
            <option value={8000}>8 seconds</option>
          </select>
        </label>{" "}
        <button onClick={() => setLoading(true)} disabled={loading}>
          Start request
        </button>
      </p>
      <p>
        {!loading && "Idle."}
        {loading && !slow && "Loading..."}
        {loading && slow && "Still working. This is taking longer than usual."}
      </p>
      <p style={{ opacity: 0.7 }}>
        The notice appears after 3 seconds. A 2 second request never shows it.
      </p>
    </div>
  );
};
