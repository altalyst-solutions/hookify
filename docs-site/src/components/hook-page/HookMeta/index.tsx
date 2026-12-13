import Link from "@docusaurus/Link";
import { useAllDocsData, useDoc } from "@docusaurus/plugin-content-docs/client";
import useDocusaurusContext from "@docusaurus/useDocusaurusContext";
import { HookSize } from "@site/src/components/hook-page/HookSize";
import { MetaBar } from "@site/src/components/ui/MetaBar";
import { Pill } from "@site/src/components/ui/Pill";
import { useDocFrontMatter } from "@site/src/data/hook-data";
import type { ReactNode } from "react";

/** The GitHub folder that holds the hook source files, without the revision. */
const SOURCE_URL = "https://github.com/altalyst-solutions/hookify/blob";

/** The npm page of the library. */
const NPM_URL = "https://www.npmjs.com/package/@altalyst/hookify";

/** The API reference folders a hook can be documented under, in order. */
const API_KINDS = ["functions", "variables"];

/**
 * The line above a hook page's title: its category, gzipped size and a
 * deprecation notice on the left, and links to the source, the API reference
 * and npm on the right. The source link points at the revision the docs are
 * built from, so the stable docs show the released code, not unreleased changes
 * on `main`.
 *
 * @returns The header row, or nothing outside the hook pages.
 */
export const HookMeta = (): ReactNode => {
  const { metadata } = useDoc();
  const { siteConfig } = useDocusaurusContext();
  const { category = "", deprecated } = useDocFrontMatter();
  const docs = useAllDocsData().default?.versions[0]?.docs ?? [];

  if (!metadata.id.startsWith("hooks/")) {
    return null;
  }

  const file = metadata.id.replace("hooks/", "");
  const revision = String(
    siteConfig.customFields?.hookifyGitRevision ?? "main"
  );
  const sourceUrl = `${SOURCE_URL}/${revision}/packages/hookify/src/hooks/${file}.ts`;
  // Hooks written as `const` arrow functions are documented as variables, so
  // look the page up instead of assuming the folder.
  const apiPath = API_KINDS.map((kind) => `api/${kind}/${metadata.title}`)
    .map((id) => docs.find((doc) => doc.id === id)?.path)
    .find((path) => path !== undefined);

  return (
    <MetaBar
      badges={
        <>
          {category && (
            <Pill tone="accent" capitalize>
              {category}
            </Pill>
          )}
          {deprecated && <Pill tone="warning">Deprecated</Pill>}
          <HookSize docId={metadata.id} />
        </>
      }
      links={
        <>
          <a href={sourceUrl} target="_blank" rel="noreferrer">
            Source
          </a>
          {apiPath && <Link to={apiPath}>API</Link>}
          <a href={NPM_URL} target="_blank" rel="noreferrer">
            npm
          </a>
        </>
      }
    />
  );
};
