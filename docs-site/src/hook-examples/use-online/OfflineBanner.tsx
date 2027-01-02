import { useOnline } from "@altalyst/hookify";

export const OfflineBanner = () => {
  const isOnline = useOnline();

  return (
    <p
      role="status"
      style={{
        padding: "10px",
        borderRadius: "4px",
        background: isOnline
          ? "rgba(76, 175, 80, 0.15)"
          : "rgba(244, 67, 54, 0.15)",
      }}
    >
      {isOnline
        ? "You're online."
        : "You're offline. Changes will be sent when you reconnect."}
    </p>
  );
};
