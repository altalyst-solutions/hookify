import { useFocusWithin } from "@altalyst/hookify";

export const ToolbarEditor = () => {
  const { ref, focused } = useFocusWithin<HTMLDivElement>();

  return (
    <div
      ref={ref}
      style={{
        padding: 12,
        border: "2px solid",
        borderColor: focused
          ? "Highlight"
          : "color-mix(in srgb, CanvasText 25%, transparent)",
        borderRadius: 6,
      }}
    >
      <h2>Editor with a toolbar</h2>
      <div style={{ minHeight: 32 }}>
        {focused && (
          <>
            <button type="button">Bold</button>{" "}
            <button type="button">Italic</button>
          </>
        )}
      </div>
      <textarea aria-label="Notes" rows={3} placeholder="Click here" />
      <p style={{ opacity: 0.7 }}>
        The toolbar shows while focus is in the box. Tab to a toolbar button and
        it stays, because the button is inside the box.
      </p>
    </div>
  );
};
