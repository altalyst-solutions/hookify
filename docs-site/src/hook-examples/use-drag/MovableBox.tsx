import { useDrag } from "@altalyst/hookify";
import { useState } from "react";

export const MovableBox = () => {
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [clicks, setClicks] = useState(0);
  const { dragging, handlers } = useDrag({
    onStart: () => position,
    onMove: ({ x, y, start }) =>
      setPosition({ x: start.x + x, y: start.y + y }),
    onEnd: ({ start, moved, cancelled }) => {
      if (cancelled) setPosition(start);
      else if (!moved) setClicks((count) => count + 1);
    },
  });

  return (
    <>
      <h2>Drag or click the box</h2>
      <div style={{ height: 160 }}>
        <div
          style={{
            display: "inline-block",
            padding: 16,
            border: "2px solid",
            borderRadius: 6,
            cursor: dragging ? "grabbing" : "grab",
            touchAction: "none",
            transform: `translate(${position.x}px, ${position.y}px)`,
          }}
          {...handlers}
        >
          Clicked {clicks} time{clicks === 1 ? "" : "s"}
        </div>
      </div>
    </>
  );
};
