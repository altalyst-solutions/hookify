import { useHotkey } from "@altalyst/hookify";
import { useState } from "react";

export const CommandPalette = () => {
  const [open, setOpen] = useState(false);

  // Cmd+K on a Mac, Ctrl+K elsewhere. It fires even while a field has focus.
  useHotkey("mod+k", () => setOpen((value) => !value));
  useHotkey("escape", () => setOpen(false), {
    enabled: open,
    enableOnFormTags: true,
  });

  return (
    <div>
      <h2>Toggle with mod+k</h2>
      <p style={{ opacity: 0.7 }}>
        Press Cmd+K (Mac) or Ctrl+K. Escape closes it while it is open. Click
        the preview first so it has keyboard focus.
      </p>
      {open && (
        <div
          style={{
            border: "1px solid color-mix(in srgb, CanvasText 30%, transparent)",
            borderRadius: 6,
            padding: 12,
          }}
        >
          <input placeholder="Search..." />
        </div>
      )}
    </div>
  );
};
