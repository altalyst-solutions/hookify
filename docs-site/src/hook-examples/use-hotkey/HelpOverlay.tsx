import { useHotkey } from "@altalyst/hookify";
import { useState } from "react";

export const HelpOverlay = () => {
  const [open, setOpen] = useState(false);
  const [typeInFields, setTypeInFields] = useState(false);
  const [note, setNote] = useState("");

  // A shortcut with no ctrl or meta is ignored while typing in a field, so
  // typing a question mark in the note below does not open the overlay,
  // unless enableOnFormTags is on.
  useHotkey("shift+?", () => setOpen((value) => !value), {
    enableOnFormTags: typeInFields,
  });

  return (
    <div>
      <h2>Ignored while typing</h2>
      <p>
        Press <kbd>?</kbd> to {open ? "close" : "open"} the help overlay.
      </p>
      <label>
        Note:{" "}
        <input
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="Type a ? here"
        />
      </label>{" "}
      <label>
        <input
          type="checkbox"
          checked={typeInFields}
          onChange={(event) => setTypeInFields(event.target.checked)}
        />{" "}
        enableOnFormTags
      </label>
      {open && (
        <p
          style={{
            border: "1px solid color-mix(in srgb, CanvasText 30%, transparent)",
            borderRadius: 6,
            padding: 12,
          }}
        >
          mod+k opens the palette. ? toggles this help.
        </p>
      )}
    </div>
  );
};
