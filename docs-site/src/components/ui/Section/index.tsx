import Heading from "@theme/Heading";
import type { ReactNode } from "react";

import styles from "./styles.module.css";

/** Props for {@link Section}. */
interface SectionProps {
  /** The centred heading of the section. */
  title: string;
  /** The content under the heading. */
  children: ReactNode;
}

/**
 * A band of a landing page: a centred heading and some content, in the page
 * container.
 *
 * @param props - See {@link SectionProps}.
 * @returns The section.
 */
export const Section = ({ title, children }: SectionProps): ReactNode => (
  <section className={styles.section}>
    <div className="container">
      <Heading as="h2" className={styles.title}>
        {title}
      </Heading>
      {children}
    </div>
  </section>
);
