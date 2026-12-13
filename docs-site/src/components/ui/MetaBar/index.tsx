import type { ReactNode } from "react";

import styles from "./styles.module.css";

/** Props for {@link MetaBar}. */
interface MetaBarProps {
  /** The labels on the left, such as pills. */
  badges: ReactNode;
  /** The links on the right, as `<a>` elements or links. */
  links: ReactNode;
}

/**
 * The line above the title of a docs page: labels on the left and links on the
 * right. The links are styled as small buttons.
 *
 * @param props - See {@link MetaBarProps}.
 * @returns The row.
 */
export const MetaBar = ({ badges, links }: MetaBarProps): ReactNode => (
  <div className={styles.meta}>
    <div className={styles.badges}>{badges}</div>
    <div className={styles.links}>{links}</div>
  </div>
);
