import { useHookCatalog, useHookData } from "@site/src/data/hook-data";
import { formatSize } from "@site/src/lib/format-size";
import type { ReactNode } from "react";

import styles from "./styles.module.css";

/**
 * Numbers taken from the generated hook data: how many hooks there are and
 * how small the package is. Shows nothing when the sizes weren't generated.
 *
 * @returns The stats strip.
 */
export const Stats = (): ReactNode => {
  const { bundle } = useHookData();
  const count = useHookCatalog().length;

  if (count === 0) {
    return null;
  }

  const stats = [
    { value: String(count), label: "hooks" },
    ...(bundle
      ? [{ value: formatSize(bundle), label: "gzipped, whole package" }]
      : []),
    { value: "0", label: "runtime dependencies" },
  ];

  return (
    <section className={styles.stats}>
      <div className={`container ${styles.statsInner}`}>
        {stats.map((stat) => (
          <div key={stat.label} className={styles.stat}>
            <span className={styles.statValue}>{stat.value}</span>
            <span className={styles.statLabel}>{stat.label}</span>
          </div>
        ))}
      </div>
    </section>
  );
};
