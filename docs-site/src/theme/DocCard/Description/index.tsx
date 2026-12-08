import type DescriptionType from "@theme/DocCard/Description";
import { usePluginData } from "@docusaurus/useGlobalData";
import Description from "@theme-original/DocCard/Description";
import type { ComponentProps, ReactNode } from "react";

import { HookSize } from "@site/src/components/HookSize";
import type { CatalogHook } from "@site/src/hook-catalog";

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
  const catalog = usePluginData("hookify-hook-catalog") as
    { hooks: CatalogHook[] } | undefined;
  const category = catalog?.hooks.find(
    (hook) => hook.docId === docId
  )?.category;

  return (
    <>
      <Description {...props} />
      {docId?.startsWith("hooks/") && (
        <p className={styles.meta}>
          {category && <span className={styles.category}>{category}</span>}
          <HookSize docId={docId} variant="text" />
        </p>
      )}
    </>
  );
}
