import { useHydrated } from "@altalyst/hookify";
import { useState } from "react";

export const ClientOnlyButton = () => {
  const hydrated = useHydrated();
  const [copied, setCopied] = useState(false);

  // Without a script the button does nothing, so it is left out of the
  // server markup and shown once the page is live.
  if (!hydrated) {
    return null;
  }

  const copy = async () => {
    await navigator.clipboard.writeText("npm install @altalyst/hookify");
    setCopied(true);
  };

  return (
    <div>
      <h2>Control that needs a script</h2>
      <button onClick={copy}>
        {copied ? "Copied" : "Copy install command"}
      </button>
    </div>
  );
};
