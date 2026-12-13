import Link from "@docusaurus/Link";
import {
  HERO_SAMPLE,
  INSTALL_COMMAND,
} from "@site/src/components/home/content";
import { CopyButton } from "@site/src/components/ui/CopyButton";
import CodeBlock from "@theme/CodeBlock";
import Heading from "@theme/Heading";
import type { ReactNode } from "react";

import styles from "./styles.module.css";

/**
 * The headline, the install command and a code sample.
 *
 * @returns The hero section.
 */
export const Hero = (): ReactNode => (
  <header className={styles.hero}>
    <div className={`container ${styles.heroInner}`}>
      <div>
        <span className={styles.badge}>React 18 and 19</span>
        <Heading as="h1" className={styles.title}>
          React hooks that just work.
        </Heading>
        <p className={styles.subtitle}>
          A small, typed, SSR-safe collection of hooks with live examples, test
          helpers and an ESLint plugin.
        </p>
        <div className={styles.actions}>
          <Link
            className="button button--primary button--lg"
            to="/getting-started"
          >
            Get started
          </Link>
          <Link className="button button--secondary button--lg" to="/hooks">
            Browse hooks
          </Link>
        </div>
        <div className={styles.install}>
          <code>{INSTALL_COMMAND}</code>
          <CopyButton
            variant="text"
            text={INSTALL_COMMAND}
            label="Copy the install command"
          />
        </div>
      </div>
      <div className={styles.heroCode}>
        <CodeBlock language="tsx" title="Search.tsx">
          {HERO_SAMPLE}
        </CodeBlock>
      </div>
    </div>
  </header>
);
