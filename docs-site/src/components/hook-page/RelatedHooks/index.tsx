import { useDoc } from "@docusaurus/plugin-content-docs/client";
import { HookCard } from "@site/src/components/hook-page/HookCard";
import { CardGrid } from "@site/src/components/ui/Card";
import { useDocFrontMatter, useHookCatalog } from "@site/src/data/hook-data";
import type { ReactNode } from "react";

import styles from "./styles.module.css";

/**
 * Cards for the hooks a page lists in its `related` front matter, shown below
 * the page content. Names that are not in the catalog, such as deprecated
 * hooks, are left out.
 *
 * @returns The related hooks section, or nothing when the page has none.
 */
export const RelatedHooks = (): ReactNode => {
  const { metadata } = useDoc();
  const { related: names } = useDocFrontMatter();
  const catalog = useHookCatalog();

  if (!metadata.id.startsWith("hooks/") || !names) {
    return null;
  }

  const related = names.flatMap((name) => {
    const hook = catalog.find((entry) => entry.name === name);
    return hook ? [hook] : [];
  });

  if (related.length === 0) {
    return null;
  }

  return (
    <section className={styles.related} aria-labelledby="related-hooks">
      <h2 id="related-hooks" className={styles.title}>
        Related hooks
      </h2>
      <CardGrid min="15rem" gap="0.75rem">
        {related.map((hook) => (
          <HookCard key={hook.docId} hook={hook} compact />
        ))}
      </CardGrid>
    </section>
  );
};
