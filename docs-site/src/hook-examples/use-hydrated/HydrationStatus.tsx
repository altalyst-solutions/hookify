import { useHydrated } from "@altalyst/hookify";

export const HydrationStatus = () => {
  const hydrated = useHydrated();

  return (
    <div>
      <h2>Hydration status</h2>
      <p>
        The page is {hydrated ? "live in the browser" : "still server markup"}.
      </p>
      <p style={{ opacity: 0.7 }}>
        This preview renders on the client only, so the value is{" "}
        <code>true</code> on the first render. In a server-rendered app it is{" "}
        <code>false</code> in the server markup and during hydration, then{" "}
        <code>true</code>.
      </p>
    </div>
  );
};
