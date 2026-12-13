import clsx from "clsx";
import type { ReactNode } from "react";

import styles from "./styles.module.css";

/** Props for {@link Pill}. */
interface PillProps {
  /**
   * The look: `neutral` is a quiet grey, `accent` uses the site's accent
   * colour and `warning` is outlined in the warning colour. Default is
   * `neutral`.
   */
  tone?: "neutral" | "accent" | "warning";
  /**
   * The padding: `md` for a line of its own, such as above a page title, and
   * `sm` inside a card. Default is `md`.
   */
  size?: "md" | "sm";
  /** Whether to write the text in the monospace font. Default is `false`. */
  mono?: boolean;
  /** Whether to capitalise the text. Default is `false`. */
  capitalize?: boolean;
  /** A tooltip. */
  title?: string;
  /** The text. */
  children: ReactNode;
}

/**
 * A small rounded label, such as the category or the gzipped size of a hook.
 *
 * @param props - See {@link PillProps}.
 * @returns The label.
 */
export const Pill = ({
  tone = "neutral",
  size = "md",
  mono = false,
  capitalize = false,
  title,
  children,
}: PillProps): ReactNode => (
  <span
    className={clsx(
      styles.pill,
      styles[tone],
      styles[size],
      mono && styles.mono,
      capitalize && styles.capitalize
    )}
    title={title}
  >
    {children}
  </span>
);
