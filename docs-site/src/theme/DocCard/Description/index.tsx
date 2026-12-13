import { HookSize } from "@site/src/components/hook-page/HookSize";
import { Pill } from "@site/src/components/ui/Pill";
import { useHookCatalog } from "@site/src/data/hook-data";
import type DescriptionType from "@theme/DocCard/Description";
import Description from "@theme-original/DocCard/Description";
import type { ComponentProps, ReactNode } from "react";

import styles from "./styles.module.css";

/**
 * Wraps the description of a card on a generated index page to add a hook's
 * category and gzipped size below it. Cards for pages outside `/hooks` are unchanged.
 *
 * @param props - The props of the original component.
 * @returns The original description, followed by the category and size for
 *   hook cards.
 */
export default function DescriptionWrapper(
  props: ComponentProps<typeof DescriptionType>
): ReactNode {
  const { item } = props;
  const docId = item.type === "link" ? item.docId : undefined;
  const catalog = useHookCatalog();
  const category = catalog.find((hook) => hook.docId === docId)?.category;

  return (
    <>
      <Description {...props} />
      {docId?.startsWith("hooks/") && (
        <p className={styles.meta}>
          {category && (
            <Pill tone="accent" size="sm" capitalize>
              {category}
            </Pill>
          )}
          <HookSize docId={docId} variant="text" />
        </p>
      )}
    </>
  );
}
