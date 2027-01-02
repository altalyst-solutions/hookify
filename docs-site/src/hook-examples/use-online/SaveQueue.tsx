import { useOnline } from "@altalyst/hookify";
import { useState } from "react";

export const SaveQueue = () => {
  const [waiting, setWaiting] = useState(0);
  const [sent, setSent] = useState(0);
  const isOnline = useOnline({
    // Send everything that queued up while offline.
    onChange: (online) => {
      if (!online) return;
      setSent((count) => count + waiting);
      setWaiting(0);
    },
  });

  const save = () => {
    if (isOnline) {
      setSent((count) => count + 1);
    } else {
      setWaiting((count) => count + 1);
    }
  };

  return (
    <div
      style={{
        padding: "20px",
        border: "1px solid rgba(128, 128, 128, 0.5)",
        borderRadius: "8px",
      }}
    >
      <button onClick={save}>Save</button>
      <p>Sent: {sent}</p>
      <p>Waiting for a connection: {waiting}</p>
    </div>
  );
};
