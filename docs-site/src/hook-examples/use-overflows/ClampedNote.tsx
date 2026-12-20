import { useOverflows } from "@altalyst/hookify";
import { useState } from "react";

const SHORT = "A short note that fits.";
const LONG =
  "A longer note that does not fit in three lines. It keeps going so that the text is cut off by the line clamp, which is when a Show more button is useful. Resize the preview to change how much of it fits.";

export const ClampedNote = () => {
  const [text, setText] = useState(LONG);
  const [expanded, setExpanded] = useState(false);
  // Stop measuring while open: the note cannot overflow its full height, and
  // the last answer is kept so the Show less button stays.
  const { ref, overflows } = useOverflows<HTMLParagraphElement>({
    enabled: !expanded,
  });

  return (
    <div>
      <h2>Clamped note</h2>
      <p
        ref={ref}
        style={
          expanded
            ? undefined
            : {
                display: "-webkit-box",
                WebkitLineClamp: 3,
                WebkitBoxOrient: "vertical",
                overflow: "hidden",
              }
        }
      >
        {text}
      </p>
      {overflows && (
        <button type="button" onClick={() => setExpanded((open) => !open)}>
          {expanded ? "Show less" : "Show more"}
        </button>
      )}{" "}
      <button
        type="button"
        onClick={() => setText((value) => (value === LONG ? SHORT : LONG))}
      >
        Swap the text
      </button>
    </div>
  );
};
