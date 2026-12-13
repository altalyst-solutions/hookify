import Link from "@docusaurus/Link";
import clsx from "clsx";
import type { CSSProperties, ReactNode } from "react";

import styles from "./styles.module.css";

/** Props for {@link Card}. */
interface CardProps {
  /** Makes the card a link to this path. Without it the card is a plain box. */
  to?: string;
  /**
   * The padding, and the size of the text inside: `sm` for a row of related
   * items and `md` for a page section. Default is `md`.
   */
  size?: "sm" | "md";
  /**
   * What a link card does when it is hovered: `none`, `lift` (the border turns
   * to the accent colour and the card rises a little) or `lift-shadow` (the
   * same, with a shadow). Default is `none`.
   */
  hover?: "none" | "lift" | "lift-shadow";
  /**
   * The content: a heading or a code name, then a paragraph, which the card
   * styles.
   */
  children: ReactNode;
}

/**
 * A bordered box on the surface colour, such as a hook in a list or a feature
 * on the homepage.
 *
 * @param props - See {@link CardProps}.
 * @returns The card.
 */
export const Card = ({
  to,
  size = "md",
  hover = "none",
  children,
}: CardProps): ReactNode => {
  const className = clsx(
    styles.card,
    styles[size],
    hover !== "none" && styles.lift,
    hover === "lift-shadow" && styles.shadow
  );
  return to ? (
    <Link className={className} to={to}>
      {children}
    </Link>
  ) : (
    <div className={className}>{children}</div>
  );
};

/** Props for {@link CardGrid}. */
interface CardGridProps {
  /** The narrowest a card may be, as a CSS length. Default is `18rem`. */
  min?: string;
  /** The space between cards, as a CSS length. Default is `1rem`. */
  gap?: string;
  /** The cards. */
  children: ReactNode;
}

/**
 * Lays cards out in as many columns as fit.
 *
 * @param props - See {@link CardGridProps}.
 * @returns The grid.
 */
export const CardGrid = ({ min, gap, children }: CardGridProps): ReactNode => (
  <div
    className={styles.grid}
    style={{ "--card-min": min, "--card-gap": gap } as CSSProperties}
  >
    {children}
  </div>
);
