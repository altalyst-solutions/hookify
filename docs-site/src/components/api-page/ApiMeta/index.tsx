import Link from "@docusaurus/Link";
import { useAllDocsData, useDoc } from "@docusaurus/plugin-content-docs/client";
import { MetaBar } from "@site/src/components/ui/MetaBar";
import { Pill } from "@site/src/components/ui/Pill";
import { useDocFrontMatter, useHookCatalog } from "@site/src/data/hook-data";
import {
  guideIdFromSource,
  hookNameCandidates,
  toHookDocId,
} from "@site/src/lib/hook-names";
import type { ReactNode } from "react";

import styles from "./styles.module.css";

/** The label shown for each kind of symbol, by the `apiKind` front matter. */
const KIND_LABELS: Record<string, string> = {
  function: "Function",
  interface: "Interface",
  "type-alias": "Type alias",
  variable: "Variable",
  class: "Class",
};

/**
 * Shows the text of a `@deprecated` tag, turning the names of hooks that have
 * a guide page into links so the replacement is one click away.
 *
 * @param props - The text and a lookup from a hook name to its guide path.
 * @returns The text as inline content.
 */
const DeprecationText = ({
  text,
  guidePath,
}: {
  /** The text of the tag, with names in backticks. */
  text: string;
  /** Finds the guide page of a hook name, if it has one. */
  guidePath: (name: string) => string | undefined;
}): ReactNode =>
  text
    .replace(/\s+/g, " ")
    .split(/`([^`]+)`/)
    .map((part, index) => {
      if (index % 2 === 0) {
        return part;
      }
      const path = guidePath(part);
      return path ? (
        <Link key={index} to={path}>
          <code>{part}</code>
        </Link>
      ) : (
        <code key={index}>{part}</code>
      );
    });

/**
 * The header of an API page: the kind of symbol, the category of the hook it
 * belongs to, links to that hook's guide and to the source on GitHub, and a
 * banner when the symbol is deprecated. It reads what the typedoc plugin wrote
 * into the front matter of the page.
 *
 * @returns The header, or nothing outside the generated API pages.
 */
export const ApiMeta = (): ReactNode => {
  const { metadata } = useDoc();
  const {
    apiKind: kind,
    apiSource: source = "",
    apiDeprecated: deprecated = "",
  } = useDocFrontMatter();
  const docs = useAllDocsData().default?.versions[0]?.docs ?? [];
  const catalog = useHookCatalog();

  if (!metadata.id.startsWith("api/") || !kind) {
    return null;
  }

  const guidePath = (name: string): string | undefined =>
    docs.find((doc) => doc.id === toHookDocId(name))?.path;

  const symbol = metadata.id.split("/").pop() ?? "";
  const guideDoc = [
    guideIdFromSource(source),
    ...hookNameCandidates(symbol).map(toHookDocId),
  ]
    .map((id) => docs.find((doc) => doc.id === id))
    .find((doc) => doc !== undefined);
  const guide = guideDoc?.path;
  const category = catalog.find(
    (hook) => hook.docId === guideDoc?.id
  )?.category;

  return (
    <>
      <MetaBar
        badges={
          <>
            <Pill>{KIND_LABELS[kind] ?? kind}</Pill>
            {category && (
              <Pill tone="accent" capitalize>
                {category}
              </Pill>
            )}
            {deprecated && <Pill tone="warning">Deprecated</Pill>}
          </>
        }
        links={
          <>
            {guide && <Link to={guide}>Guide</Link>}
            {source && (
              <a href={source} target="_blank" rel="noreferrer">
                Source
              </a>
            )}
          </>
        }
      />
      {deprecated && (
        <div className={styles.banner} role="note">
          <strong>Deprecated.</strong>{" "}
          <DeprecationText text={deprecated} guidePath={guidePath} />
        </div>
      )}
    </>
  );
};
