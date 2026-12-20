import { useVisualViewport } from "@altalyst/hookify";

export const ZoomHint = () => {
  const { scale } = useVisualViewport();
  const zoomed = scale > 1.01;

  return (
    <p
      style={{
        padding: 8,
        borderRadius: 6,
        background: zoomed
          ? "color-mix(in srgb, Highlight 25%, transparent)"
          : "color-mix(in srgb, CanvasText 8%, transparent)",
      }}
    >
      {zoomed ? "The page is zoomed in." : "The page is at its normal zoom."}
    </p>
  );
};
