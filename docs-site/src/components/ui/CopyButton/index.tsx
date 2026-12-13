import { useClipboard } from "@altalyst/hookify";
import { translate } from "@docusaurus/Translate";
import Button from "@theme/CodeBlock/Buttons/Button";
import IconCopy from "@theme/Icon/Copy";
import IconSuccess from "@theme/Icon/Success";
import clsx from "clsx";
import type { ReactNode } from "react";

import styles from "./styles.module.css";

/** How long, in milliseconds, each variant shows that the text was copied. */
const COPIED_DURATION = { icon: 1000, text: 1500 };

/** Props for {@link CopyButton}. */
interface CopyButtonProps {
  /**
   * The text to copy, or a function that reads it when the button is clicked,
   * for text that is only known then.
   */
  text: string | (() => string);
  /**
   * `icon` is a square button that shows the copy icon, then a tick, like the
   * button on the theme's code blocks. `text` is a button that says "Copy",
   * then "Copied". Default is `icon`.
   */
  variant?: "icon" | "text";
  /** The accessible name of a `text` button, such as "Copy the install command". */
  label?: string;
  /**
   * Extra classes, which place an `icon` button over a block and decide when it
   * is visible.
   */
  className?: string;
}

/**
 * A button that copies some text to the clipboard and then briefly shows that
 * it did. Where the Clipboard API is missing, which is outside a secure
 * context, nothing is copied and "copied" is never shown.
 *
 * @param props - See {@link CopyButtonProps}.
 * @returns The button.
 */
export const CopyButton = ({
  text,
  variant = "icon",
  label,
  className,
}: CopyButtonProps): ReactNode => {
  const { copy, copied } = useClipboard({ timeout: COPIED_DURATION[variant] });
  const onClick = (): void =>
    void copy(typeof text === "function" ? text() : text);

  if (variant === "text") {
    return (
      <button
        type="button"
        className={clsx(styles.textButton, className)}
        onClick={onClick}
        aria-label={label}
      >
        {copied ? "Copied" : "Copy"}
      </button>
    );
  }

  return (
    <Button
      aria-label={
        copied
          ? translate({
              id: "theme.CodeBlock.copied",
              message: "Copied",
              description: "The copied button label on code blocks",
            })
          : translate({
              id: "theme.CodeBlock.copyButtonAriaLabel",
              message: "Copy code to clipboard",
              description: "The ARIA label for copy code blocks button",
            })
      }
      title={translate({
        id: "theme.CodeBlock.copy",
        message: "Copy",
        description: "The copy button label on code blocks",
      })}
      className={clsx(styles.iconButton, copied && styles.copied, className)}
      onClick={onClick}
    >
      <span className={styles.icons} aria-hidden="true">
        <IconCopy className={styles.icon} />
        <IconSuccess className={styles.successIcon} />
      </span>
    </Button>
  );
};
