import { useEffect, useState } from "react";

/** Options for {@link useCapsLock}. */
export interface UseCapsLockOptions {
  /**
   * Whether to track Caps Lock. While `false` nothing is listened for and the
   * hook returns `false`. After it becomes `true` again, the hook returns
   * `false` until the next key press or click. Default is `true`.
   */
  enabled?: boolean;
}

/** The events that carry the state of Caps Lock. */
const EVENT_TYPES = ["keydown", "keyup", "mousedown"] as const;

/**
 * Tells whether an event can report the state of Caps Lock.
 *
 * When Chrome fills a saved login, it sends `keydown` and `keyup` as plain
 * `Event` objects without `getModifierState`, so calling it would throw.
 *
 * @param event - Any event sent as one of {@link EVENT_TYPES}.
 * @returns `true` when the event is a real keyboard or mouse event.
 */
const hasModifierState = (event: Event): event is KeyboardEvent | MouseEvent =>
  "getModifierState" in event;

/**
 * Tells whether Caps Lock is on, for example to warn someone who is typing a
 * password.
 *
 * Browsers cannot be asked for the state of Caps Lock. They only report it on
 * keyboard and mouse events, so the hook returns `false` until the first key
 * press or click anywhere on the page, even if Caps Lock is already on. If it
 * is switched while another window has focus, the result is corrected by the
 * next key press or click.
 *
 * The hook handles the cases that a `keydown` handler of your own tends to
 * miss:
 *
 * - Chrome sends key events that are not keyboard events when it fills a saved
 *   login. They are ignored instead of throwing an error.
 * - Chromium on Linux still reports Caps Lock as on while the key that turns it
 *   off is pressed and released. The hook returns `false` on that release.
 * - macOS sends only `keydown` when Caps Lock is turned on and only `keyup` when
 *   it is turned off, so the hook listens for both.
 *
 * It listens on `window` in the capture phase, so a handler that stops an event
 * from propagating does not hide it. The component renders again only when the
 * result changes. The listeners are removed on unmount, and the hook returns
 * `false` on the server and in the first client render.
 *
 * @param options - See {@link UseCapsLockOptions | the options}.
 * @returns `true` while Caps Lock is known to be on.
 *
 * @example
 * ```tsx
 * const PasswordField = () => {
 *   const capsLock = useCapsLock();
 *
 *   return (
 *     <>
 *       <input type="password" aria-describedby="caps-lock" />
 *       <p id="caps-lock" role="status">
 *         {capsLock && "Caps Lock is on"}
 *       </p>
 *     </>
 *   );
 * };
 * ```
 *
 * @example
 * ```tsx
 * // Stop tracking while the password is shown, because the user can see it.
 * const [visible, setVisible] = useState(false);
 * const capsLock = useCapsLock({ enabled: !visible });
 * ```
 *
 * @see {@link https://developer.mozilla.org/en-US/docs/Web/API/KeyboardEvent/getModifierState | KeyboardEvent.getModifierState}
 *
 * For a live, editable example, see the [useCapsLock docs page](https://altalyst-solutions.github.io/hookify/hooks/use-caps-lock).
 */
export const useCapsLock = (options?: UseCapsLockOptions): boolean => {
  const enabled = options?.enabled ?? true;

  /** The last state read from an event. */
  const [capsLock, setCapsLock] = useState(false);

  useEffect(() => {
    if (!enabled) return;

    /** Whether Caps Lock was on at the last event since the window had focus. */
    let wasOn = false;
    /** Whether Caps Lock was pressed while it was on, and still reported as on. */
    let pressedWhileOn = false;

    const handleEvent = (event: Event) => {
      if (!hasModifierState(event)) return;

      let isOn = event.getModifierState("CapsLock");
      if ("key" in event && event.key === "CapsLock") {
        if (event.type === "keyup") {
          // Pressing the key while it is on turns it off, but Chromium on Linux
          // reports the old state for the press and the release. Everywhere
          // else at least one of the two already reports it as off.
          if (pressedWhileOn) isOn = false;
          pressedWhileOn = false;
        } else if (!event.repeat) {
          pressedWhileOn = wasOn && isOn;
        }
      }

      wasOn = isOn;
      setCapsLock(isOn);
    };

    // Caps Lock can be switched while another window has focus, so the last
    // state can't be used to interpret the next press of the key.
    const handleBlur = () => {
      wasOn = false;
      pressedWhileOn = false;
    };

    for (const type of EVENT_TYPES) {
      window.addEventListener(type, handleEvent, true);
    }
    window.addEventListener("blur", handleBlur);

    return () => {
      for (const type of EVENT_TYPES) {
        window.removeEventListener(type, handleEvent, true);
      }
      window.removeEventListener("blur", handleBlur);
      setCapsLock(false);
    };
  }, [enabled]);

  return enabled && capsLock;
};
