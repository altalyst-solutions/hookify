import { useVisualViewport } from "@altalyst/hookify";

export const ViewportReadout = () => {
  const { width, height, offsetLeft, offsetTop, scale } = useVisualViewport({
    defaultSize: { width: 0, height: 0 },
  });

  return (
    <div>
      <h2>Visual viewport</h2>
      <ul>
        <li>
          Size: {Math.round(width)} x {Math.round(height)} px
        </li>
        <li>
          Offset: {Math.round(offsetLeft)}, {Math.round(offsetTop)} px
        </li>
        <li>Scale: {scale.toFixed(2)}</li>
      </ul>
      <p style={{ opacity: 0.7 }}>
        Pinch-zoom the preview on a touch device, or open the on-screen
        keyboard, and the numbers change. The layout viewport (
        <code>window.innerHeight</code>) does not follow a pinch-zoom.
      </p>
    </div>
  );
};
