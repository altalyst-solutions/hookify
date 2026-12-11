import Link from "@docusaurus/Link";
import { useAllDocsData, useDoc } from "@docusaurus/plugin-content-docs/client";
import { usePluginData } from "@docusaurus/useGlobalData";
import type { ReactNode } from "react";

import hookStyles from "@site/src/components/HookMeta/styles.module.css";
import type { CatalogHook } from "@site/src/hook-catalog";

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
 * Converts a hook name to the id of its guide page.
 *
 * @param name - The hook name, such as `useDebouncedValue`.
 * @returns The doc id, such as `hooks/use-debounced-value`.
 */
const toGuideId = (name: string): string =>
  `hooks/${name.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase()}`;

/**
 * Finds the guide page a symbol belongs to from the file it is defined in: a
 * symbol defined in `hooks/use-api.ts` belongs to the `useApi` guide, whatever
 * its name is (`ApiError`, `UseApiOptions`, ...).
 *
 * @param sourceUrl - The link to the source line, from the front matter.
 * @returns The id of the guide page, such as `hooks/use-api`, or `undefined`.
 */
const guideIdFromSource = (sourceUrl: string): string | undefined => {
  const file = /\/hooks\/(use-[a-z0-9-]+)\.ts(?:#|$)/.exec(sourceUrl)?.[1];
  return file ? `hooks/${file}` : undefined;
};

/**
 * Lists the hook names an API symbol could belong to: `UseCooldownOptions` and
 * `UseCooldownReturn` belong to `useCooldown`, and `UseEventListener` to
 * `useEventListener`.
 *
 * @param symbol - The name of the symbol, such as `UseCooldownOptions`.
 * @returns The candidate hook names, most specific first.
 */
const hookNameCandidates = (symbol: string): string[] => {
  const stripped = /^Use(.+?)(Options|Return|Result|Controls)$/.exec(symbol);
  return [
    ...(stripped ? [`use${stripped[1]}`] : []),
    `${symbol.charAt(0).toLowerCase()}${symbol.slice(1)}`,
  ].filter((name) => /^use[A-Z]/.test(name));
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
  const { metadata, frontMatter } = useDoc();
  const docs = useAllDocsData().default?.versions[0]?.docs ?? [];
  const catalog = usePluginData("hookify-hook-catalog") as
    { hooks: CatalogHook[] } | undefined;

  const extra = frontMatter as Record<string, unknown>;
  const kind = typeof extra.apiKind === "string" ? extra.apiKind : undefined;
  if (!metadata.id.startsWith("api/") || !kind) {
    return null;
  }

  const guidePath = (name: string): string | undefined =>
    docs.find((doc) => doc.id === toGuideId(name))?.path;

  const source = typeof extra.apiSource === "string" ? extra.apiSource : "";
  const symbol = metadata.id.split("/").pop() ?? "";
  const guideDoc = [
    guideIdFromSource(source),
    ...hookNameCandidates(symbol).map(toGuideId),
  ]
    .map((id) => docs.find((doc) => doc.id === id))
    .find((doc) => doc !== undefined);
  const guide = guideDoc?.path;
  const category = catalog?.hooks.find(
    (hook) => hook.docId === guideDoc?.id
  )?.category;
  const deprecated =
    typeof extra.apiDeprecated === "string" ? extra.apiDeprecated : "";

  return (
    <>
      <div className={hookStyles.meta}>
        <div className={hookStyles.badges}>
          <span className={styles.kind}>{KIND_LABELS[kind] ?? kind}</span>
          {category && <span className={hookStyles.category}>{category}</span>}
          {deprecated && (
            <span className={hookStyles.deprecated}>Deprecated</span>
          )}
        </div>
        <div className={hookStyles.links}>
          {guide && <Link to={guide}>Guide</Link>}
          {source && (
            <a href={source} target="_blank" rel="noreferrer">
              Source
            </a>
          )}
        </div>
      </div>
      {deprecated && (
        <div className={styles.banner} role="note">
          <strong>Deprecated.</strong>{" "}
          <DeprecationText text={deprecated} guidePath={guidePath} />
        </div>
      )}
    </>
  );
};
