import { useEffect } from "react";

import { warnInDevelopment } from "../utils";
import type { EventListenerTarget } from "./use-event-listener";
import { useEventListener } from "./use-event-listener";

/** Options for {@link useHotkey}. */
export interface UseHotkeyOptions {
  /**
   * Set to `false` to stop listening, for example while a dialog that owns the
   * keyboard is open. Default is `true`.
   */
  enabled?: boolean;
  /**
   * Where to listen for key presses: an element, a ref to one, `document` or
   * `window`. A `null` target, such as a ref that is not attached yet,
   * attaches nothing. Default is `window`.
   */
  target?: EventListenerTarget<EventTarget>;
  /**
   * Call `preventDefault` on a matching key press, so the browser does not
   * also act on it (for example `mod+s` opening the save dialog). Default is
   * `true`.
   */
  preventDefault?: boolean;
  /**
   * Let the shortcut fire while focus is in an input, a textarea, a select or
   * an editable element. A combination that includes `ctrl` or `meta`, which
   * `mod` stands for, always fires, because it cannot be typed text. Default is
   * `false`.
   */
  enableOnFormTags?: boolean;
  /**
   * Let the shortcut fire again for the repeated key presses sent while the
   * key is held down. Default is `false`, so a held key runs the handler once.
   */
  repeat?: boolean;
}

/** A combination broken into the keys that must be down. */
interface ParsedCombo {
  /** The key as `KeyboardEvent.key` reports it, in lower case. */
  key: string;
  /** Whether `mod` was used, which is Cmd on Apple platforms and Ctrl elsewhere. */
  mod: boolean;
  /** Whether `ctrl` was given. */
  ctrl: boolean;
  /** Whether `meta` was given. */
  meta: boolean;
  /** Whether `alt` was given. */
  alt: boolean;
  /** Whether `shift` was given. */
  shift: boolean;
}

/** Names accepted for each modifier, mapped to the modifier they mean. */
const MODIFIERS: Readonly<Record<string, keyof Omit<ParsedCombo, "key">>> = {
  mod: "mod",
  ctrl: "ctrl",
  control: "ctrl",
  meta: "meta",
  cmd: "meta",
  command: "meta",
  alt: "alt",
  option: "alt",
  shift: "shift",
};

/** Friendly key names mapped to the value of `KeyboardEvent.key`. */
const KEY_ALIASES: Readonly<Record<string, string>> = {
  esc: "escape",
  space: " ",
  plus: "+",
  up: "arrowup",
  down: "arrowdown",
  left: "arrowleft",
  right: "arrowright",
  del: "delete",
  return: "enter",
};

/**
 * Breaks a combination such as `mod+shift+k` into its parts.
 *
 * @param combo - The combination, with parts separated by `+`.
 * @returns The parts, or `null` when no key is left after the modifiers.
 */
const parseCombo = (combo: string): ParsedCombo | null => {
  const parsed: ParsedCombo = {
    key: "",
    mod: false,
    ctrl: false,
    meta: false,
    alt: false,
    shift: false,
  };
  const parts = combo
    .toLowerCase()
    .split("+")
    .map((part) => part.trim());
  const last = parts.pop();
  for (const part of parts) {
    const modifier = MODIFIERS[part];
    if (!modifier) {
      return null;
    }
    parsed[modifier] = true;
  }
  if (!last) {
    return null;
  }
  parsed.key = KEY_ALIASES[last] ?? last;
  return parsed;
};

/**
 * Tells whether the page runs on an Apple platform, where `mod` is Cmd.
 *
 * @returns `true` on macOS, iOS and iPadOS.
 */
const isApplePlatform = (): boolean =>
  /mac|iphone|ipad|ipod/i.test(navigator.platform);

/**
 * Tells whether the key press happened somewhere the user types text.
 *
 * @param target - The element that had focus.
 * @returns `true` for an input, a textarea, a select or an editable element.
 */
const isTypingTarget = (target: EventTarget | null): boolean => {
  if (!target || !("tagName" in target)) {
    return false;
  }
  const element = target as HTMLElement;
  return (
    element.isContentEditable ||
    ["INPUT", "TEXTAREA", "SELECT"].includes(element.tagName)
  );
};

/**
 * Tells whether a key press is the given combination.
 *
 * Every modifier must match exactly, so `mod+k` does not fire for
 * `mod+shift+k`. Shift is not compared for a key that is a symbol, because
 * `KeyboardEvent.key` already reports the shifted character (`?`, not `/`).
 *
 * @param event - The key press.
 * @param combo - The parsed combination.
 * @param apple - Whether `mod` means Cmd.
 * @returns `true` when the press matches.
 */
const matches = (
  event: KeyboardEvent,
  combo: ParsedCombo,
  apple: boolean
): boolean => {
  const wantMeta = combo.meta || (combo.mod && apple);
  const wantCtrl = combo.ctrl || (combo.mod && !apple);
  const symbol = combo.key.length === 1 && !/[a-z0-9]/.test(combo.key);
  if (
    event.metaKey !== wantMeta ||
    event.ctrlKey !== wantCtrl ||
    event.altKey !== combo.alt ||
    (!symbol && event.shiftKey !== combo.shift)
  ) {
    return false;
  }
  if (event.key.toLowerCase() === combo.key) {
    return true;
  }
  // With Alt held, some layouts report a different character (Option+K gives
  // "˚" on a Mac), so fall back to the physical key for letters and digits.
  return (
    combo.alt &&
    (event.code === `Key${combo.key.toUpperCase()}` ||
      event.code === `Digit${combo.key}`)
  );
};

/**
 * Runs a function when a keyboard shortcut is pressed.
 *
 * A shortcut is written as modifiers and a key joined with `+`, such as
 * `"mod+k"`, `"shift+?"` or `"escape"`. The modifiers are `mod`, `ctrl`,
 * `meta` (or `cmd`), `alt` (or `option`) and `shift`. `mod` is Cmd on a Mac
 * and Ctrl elsewhere, so one shortcut works on both. The key is compared with
 * `KeyboardEvent.key`, ignoring case, so write the character the key types:
 * `"shift+?"`, not `"shift+/"`. Names such as `esc`, `space`, `plus`, `up`,
 * `down`, `left` and `right` are accepted for the keys that are awkward to
 * write.
 *
 * Every modifier has to match, so `"mod+k"` does not fire for `mod+shift+k`.
 * Pass an array to run the same handler for several shortcuts. A shortcut that
 * cannot be parsed never fires and logs a warning in development.
 *
 * By default the handler does not run while focus is in an input, a textarea,
 * a select or an editable element, so `"/"` does not fire while someone
 * types; a shortcut that includes `ctrl` or `meta` still does. It also does
 * not run for the repeated presses of a held key, or while an input method
 * editor is composing text. The handler is always the latest one, so an inline
 * function never causes the listener to be replaced. The listener is removed
 * on unmount, and nothing happens on the server.
 *
 * This is for single shortcuts. It does not handle sequences such as `g` then
 * `i`.
 *
 * @param combo - The shortcut, or an array of shortcuts.
 * @param handler - Called with the key press when a shortcut matches.
 * @param options - See {@link UseHotkeyOptions | the options}.
 *
 * @example
 * ```tsx
 * const SearchLauncher = () => {
 *   const [open, setOpen] = useState(false);
 *
 *   // Cmd+K on a Mac, Ctrl+K elsewhere.
 *   useHotkey("mod+k", () => setOpen((value) => !value));
 *
 *   return open ? <SearchDialog onClose={() => setOpen(false)} /> : null;
 * };
 * ```
 *
 * @example
 * ```tsx
 * const Dialog = ({ onClose }: { onClose: () => void }) => {
 *   const ref = useRef<HTMLDivElement>(null);
 *
 *   // Two shortcuts, listened for on the dialog only, and allowed while the
 *   // user types in a field inside it.
 *   useHotkey(["escape", "mod+w"], onClose, {
 *     target: ref,
 *     enableOnFormTags: true,
 *   });
 *
 *   return <div ref={ref}>...</div>;
 * };
 * ```
 *
 * @see {@link https://developer.mozilla.org/en-US/docs/Web/API/KeyboardEvent/key | KeyboardEvent.key}
 *
 * For a live, editable example, see the [useHotkey docs page](https://altalyst-solutions.github.io/hookify/hooks/use-hotkey).
 */
export const useHotkey = (
  combo: string | readonly string[],
  handler: (event: KeyboardEvent) => void,
  options?: UseHotkeyOptions
): void => {
  const {
    enabled = true,
    target,
    preventDefault = true,
    enableOnFormTags = false,
    repeat = false,
  } = options ?? {};

  /** The shortcuts as one string, so an inline array does not count as a change. */
  const comboKey = typeof combo === "string" ? combo : combo.join("\n");

  useEffect(() => {
    for (const item of comboKey.split("\n")) {
      if (!parseCombo(item)) {
        warnInDevelopment(
          `useHotkey: "${item}" is not a valid shortcut. Write modifiers and a key joined with "+", such as "mod+k".`
        );
      }
    }
  }, [comboKey]);

  /** Where to listen; `null` while disabled or when the target is not ready. */
  const listenTarget = !enabled
    ? null
    : target === undefined
      ? typeof window === "undefined"
        ? null
        : window
      : target;

  useEventListener<KeyboardEvent>(
    "keydown",
    (event) => {
      if (event.isComposing || (event.repeat && !repeat)) {
        return;
      }
      const apple = isApplePlatform();
      const typing = isTypingTarget(event.target);
      const matched = comboKey.split("\n").some((item) => {
        const parsed = parseCombo(item);
        if (!parsed || !matches(event, parsed, apple)) {
          return false;
        }
        const typesText = !(parsed.mod || parsed.ctrl || parsed.meta);
        return !(typing && typesText && !enableOnFormTags);
      });
      if (!matched) {
        return;
      }
      if (preventDefault) {
        event.preventDefault();
      }
      handler(event);
    },
    listenTarget
  );
};
