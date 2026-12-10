import Link from "@docusaurus/Link";
import { useDoc } from "@docusaurus/plugin-content-docs/client";
import { usePluginData } from "@docusaurus/useGlobalData";
import type { ReactNode } from "react";

import type { CatalogHook } from "@site/src/hook-catalog";

import styles from "./styles.module.css";

/**
 * Cards for the hooks a page lists in its `related` front matter, shown below
 * the page content. Names that are not in the catalog, such as deprecated
 * hooks, are left out.
 *
 * @returns The related hooks section, or nothing when the page has none.
 */
export const RelatedHooks = (): ReactNode => {
  const { metadata, frontMatter } = useDoc();
  const catalog = usePluginData("hookify-hook-catalog") as
    { hooks: CatalogHook[] } | undefined;

  const names = (frontMatter as Record<string, unknown>).related;
  if (!metadata.id.startsWith("hooks/") || !Array.isArray(names)) {
    return null;
  }

  const related = names.flatMap((name) => {
    const hook = catalog?.hooks.find((entry) => entry.name === name);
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
      <div className={styles.grid}>
        {related.map((hook) => (
          <Link key={hook.docId} className={styles.card} to={`/${hook.docId}`}>
            <code>{hook.name}</code>
            <p>{hook.description}</p>
          </Link>
        ))}
      </div>
    </section>
  );
};
