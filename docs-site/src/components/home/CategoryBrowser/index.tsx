import { HookCard } from "@site/src/components/hook-page/HookCard";
import { CardGrid } from "@site/src/components/ui/Card";
import { Section } from "@site/src/components/ui/Section";
import { useHookCatalog } from "@site/src/data/hook-data";
import { CATEGORIES } from "@site/src/lib/categories.mjs";
import type { ReactNode } from "react";
import { useState } from "react";

import styles from "./styles.module.css";

/**
 * Hooks grouped by category, with a tab per category.
 *
 * @returns The category browser.
 */
export const CategoryBrowser = (): ReactNode => {
  const hooks = useHookCatalog();
  const categories = CATEGORIES.filter(({ id }) =>
    hooks.some((hook) => hook.category === id)
  );
  const [active, setActive] = useState(categories[0]?.id);

  if (categories.length === 0) {
    return null;
  }

  const visible = hooks.filter((hook) => hook.category === active);

  return (
    <Section title="Find the hook you need">
      <div className={styles.tabs} role="group" aria-label="Hook categories">
        {categories.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            aria-pressed={active === id}
            className={styles.tab}
            onClick={() => setActive(id)}
          >
            {label}
          </button>
        ))}
      </div>
      <CardGrid>
        {visible.map((hook) => (
          <HookCard key={hook.docId} hook={hook} />
        ))}
      </CardGrid>
    </Section>
  );
};
