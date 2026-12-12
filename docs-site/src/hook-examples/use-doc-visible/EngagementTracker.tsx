import { useDocVisible } from "@altalyst/hookify";
import { useEffect, useRef, useState } from "react";

interface EngagementStats {
  totalTime: number;
  visibleTime: number;
  hiddenTime: number;
  tabSwitches: number;
}

export const EngagementTracker = () => {
  const isVisible = useDocVisible();
  const [stats, setStats] = useState<EngagementStats>({
    totalTime: 0,
    visibleTime: 0,
    hiddenTime: 0,
    tabSwitches: 0,
  });
  const intervalRef = useRef<number | undefined>(undefined);
  const previousVisibilityRef = useRef(isVisible);

  useEffect(() => {
    // Track tab switches
    if (previousVisibilityRef.current !== isVisible) {
      setStats((prev) => ({ ...prev, tabSwitches: prev.tabSwitches + 1 }));
      console.log(
        `📊 Tab visibility changed: ${isVisible ? "visible" : "hidden"}`
      );
    }
    previousVisibilityRef.current = isVisible;
  }, [isVisible]);

  useEffect(() => {
    intervalRef.current = window.setInterval(() => {
      setStats((prev) => ({
        ...prev,
        totalTime: prev.totalTime + 1,
        visibleTime: isVisible ? prev.visibleTime + 1 : prev.visibleTime,
        hiddenTime: !isVisible ? prev.hiddenTime + 1 : prev.hiddenTime,
      }));
    }, 1000);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [isVisible]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}m ${secs}s`;
  };

  const engagementRate =
    stats.totalTime > 0
      ? ((stats.visibleTime / stats.totalTime) * 100).toFixed(1)
      : "0.0";

  return (
    <div
      style={{
        padding: "20px",
        border: "1px solid rgba(128, 128, 128, 0.5)",
        margin: "10px",
      }}
    >
      <h2>User Engagement Tracker</h2>
      <p>
        Track how much time users actually spend viewing your page versus having
        it open in a background tab.
      </p>
      <div
        style={{
          marginTop: "15px",
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
          gap: "15px",
        }}
      >
        <div
          style={{
            background: "rgba(33, 150, 243, 0.15)",
            padding: "15px",
            borderRadius: "8px",
            textAlign: "center",
          }}
        >
          <div style={{ fontSize: "12px", opacity: 0.7, marginBottom: "5px" }}>
            Total Time
          </div>
          <div
            style={{
              fontSize: "24px",
              fontWeight: "bold",
              color: "light-dark(#1259b0, #64b5f6)",
            }}
          >
            {formatTime(stats.totalTime)}
          </div>
        </div>
        <div
          style={{
            background: "rgba(76, 175, 80, 0.15)",
            padding: "15px",
            borderRadius: "8px",
            textAlign: "center",
          }}
        >
          <div style={{ fontSize: "12px", opacity: 0.7, marginBottom: "5px" }}>
            Visible Time
          </div>
          <div
            style={{
              fontSize: "24px",
              fontWeight: "bold",
              color: "light-dark(#256b29, #81c784)",
            }}
          >
            {formatTime(stats.visibleTime)}
          </div>
        </div>
        <div
          style={{
            background: "rgba(255, 152, 0, 0.15)",
            padding: "15px",
            borderRadius: "8px",
            textAlign: "center",
          }}
        >
          <div style={{ fontSize: "12px", opacity: 0.7, marginBottom: "5px" }}>
            Hidden Time
          </div>
          <div
            style={{
              fontSize: "24px",
              fontWeight: "bold",
              color: "light-dark(#a34700, #ffb74d)",
            }}
          >
            {formatTime(stats.hiddenTime)}
          </div>
        </div>
        <div
          style={{
            background: "rgba(156, 39, 176, 0.15)",
            padding: "15px",
            borderRadius: "8px",
            textAlign: "center",
          }}
        >
          <div style={{ fontSize: "12px", opacity: 0.7, marginBottom: "5px" }}>
            Tab Switches
          </div>
          <div
            style={{
              fontSize: "24px",
              fontWeight: "bold",
              color: "light-dark(#7b1fa2, #ce93d8)",
            }}
          >
            {stats.tabSwitches}
          </div>
        </div>
      </div>
      <div
        style={{
          marginTop: "15px",
          padding: "15px",
          background: isVisible
            ? "rgba(76, 175, 80, 0.15)"
            : "rgba(244, 67, 54, 0.15)",
          borderRadius: "8px",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <span>
            <strong>Current Status:</strong>{" "}
            {isVisible ? "👁️ Viewing Page" : "🙈 Tab Hidden"}
          </span>
          <span
            style={{
              fontSize: "20px",
              fontWeight: "bold",
              color: isVisible
                ? "light-dark(#256b29, #81c784)"
                : "light-dark(#b71c1c, #ef9a9a)",
            }}
          >
            {engagementRate}% engaged
          </span>
        </div>
      </div>
      <p style={{ fontSize: "12px", opacity: 0.7, marginTop: "10px" }}>
        💡 This is useful for analytics to understand real user engagement vs.
        just page loads.
      </p>
    </div>
  );
};
