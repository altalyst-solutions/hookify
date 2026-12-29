import { useDrag } from "@altalyst/hookify";
import { useState } from "react";

const limit = (width: number) => Math.min(320, Math.max(80, width));

export const ResizablePanes = () => {
  const [width, setWidth] = useState(160);
  const { dragging, handlers } = useDrag({
    onStart: () => width,
    onMove: ({ x, start }) => setWidth(limit(start + x)),
  });

  return (
    <>
      <h2>Drag the line between the panes</h2>
      <div style={{ display: "flex", height: 120 }}>
        <div style={{ width, flexShrink: 0, overflow: "hidden" }}>
          {width}px wide
        </div>
        {/* eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- a focusable separator is the ARIA window splitter */}
        <div
          role="separator"
          aria-label="Resize the left pane"
          aria-orientation="vertical"
          aria-valuenow={width}
          aria-valuemin={80}
          aria-valuemax={320}
          // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a focusable separator is the ARIA window splitter
          tabIndex={0}
          onKeyDown={(event) => {
            const step = { ArrowLeft: -16, ArrowRight: 16 }[event.key];
            if (step) setWidth(limit(width + step));
          }}
          style={{
            width: 8,
            flexShrink: 0,
            cursor: "col-resize",
            touchAction: "none",
            background: dragging
              ? "Highlight"
              : "color-mix(in srgb, CanvasText 25%, transparent)",
          }}
          {...handlers}
        />
        <div style={{ paddingLeft: 12 }}>The rest of the width.</div>
      </div>
    </>
  );
};
