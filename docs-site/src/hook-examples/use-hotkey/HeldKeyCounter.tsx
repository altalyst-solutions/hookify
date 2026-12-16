import { useHotkey } from "@altalyst/hookify";
import { useState } from "react";

export const HeldKeyCounter = () => {
  const [repeat, setRepeat] = useState(false);
  const [count, setCount] = useState(0);

  // Holding the key sends repeated presses. They are ignored unless repeat is on.
  useHotkey("arrowup", () => setCount((value) => value + 1), { repeat });

  return (
    <div>
      <h2>Held keys</h2>
      <p>
        Hold <kbd>ArrowUp</kbd>. Count: {count}
      </p>
      <label>
        <input
          type="checkbox"
          checked={repeat}
          onChange={(event) => setRepeat(event.target.checked)}
        />{" "}
        repeat
      </label>{" "}
      <button onClick={() => setCount(0)}>Reset</button>
    </div>
  );
};
