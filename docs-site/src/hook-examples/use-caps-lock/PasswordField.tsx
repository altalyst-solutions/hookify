import { useCapsLock } from "@altalyst/hookify";
import { useState } from "react";

export const PasswordField = () => {
  const [visible, setVisible] = useState(false);

  // The warning isn't needed while the password can be read.
  const capsLock = useCapsLock({ enabled: !visible });

  return (
    <div>
      <h2>Sign in</h2>
      <label>
        Password:{" "}
        <input
          type={visible ? "text" : "password"}
          autoComplete="off"
          aria-describedby="caps-lock"
        />
      </label>{" "}
      <label>
        <input
          type="checkbox"
          checked={visible}
          onChange={(event) => setVisible(event.target.checked)}
        />{" "}
        Show password
      </label>
      {/* Always rendered, so screen readers announce the text when it appears. */}
      <p id="caps-lock" role="status" style={{ minHeight: "1.5em" }}>
        {capsLock && <strong>Caps Lock is on</strong>}
      </p>
      <p style={{ opacity: 0.7 }}>
        Click the field and press Caps Lock. The browser only reports it on a
        key press or a click, so nothing shows before the first one.
      </p>
    </div>
  );
};
