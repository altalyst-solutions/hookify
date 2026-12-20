import { useOverflows } from "@altalyst/hookify";
import { useState } from "react";

export const TagRow = () => {
  const [count, setCount] = useState(3);
  const { ref, overflows } = useOverflows<HTMLUListElement>({
    axis: "horizontal",
  });

  return (
    <div>
      <h2>Tag row</h2>
      <ul
        ref={ref}
        style={{
          display: "flex",
          gap: 8,
          margin: 0,
          padding: 0,
          listStyle: "none",
          overflowX: "auto",
        }}
      >
        {Array.from({ length: count }, (_, index) => (
          <li
            key={index}
            style={{
              flex: "none",
              padding: "2px 8px",
              borderRadius: 999,
              background: "color-mix(in srgb, CanvasText 10%, transparent)",
            }}
          >
            Tag number {index + 1}
          </li>
        ))}
      </ul>
      <p style={{ opacity: 0.7 }}>
        {overflows ? "The row scrolls sideways." : "All the tags fit."}
      </p>
      <button type="button" onClick={() => setCount((value) => value + 1)}>
        Add a tag
      </button>{" "}
      <button
        type="button"
        onClick={() => setCount((value) => Math.max(1, value - 1))}
      >
        Remove a tag
      </button>
    </div>
  );
};
