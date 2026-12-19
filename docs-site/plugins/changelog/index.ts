import fs from "node:fs";
import path from "node:path";

import type { LoadContext, Plugin } from "@docusaurus/types";

import { readGitRevision } from "../git-revision";
import {
  type ChangelogPackage,
  parseChangelog,
  parseChangeset,
  renderChangelogIndex,
  renderChangelogPage,
} from "./transform";

/** Options for {@link changelogPlugin}. */
interface ChangelogPluginOptions {
  /** The packages whose changelogs get a page, in sidebar order. */
  packages: ChangelogPackage[];
  /**
   * Whether to list the pending changesets in `.changeset` as an "Unreleased"
   * section at the top of each page. Only the next docs set it, since the
   * stable docs describe a release.
   */
  includeUnreleased?: boolean;
}

/** The folder of the generated pages, relative to the docs site. */
export const CHANGELOG_DIR = "docs/changelog";

/**
 * Reads the pending changesets, in file name order so the output is stable.
 *
 * @param changesetDir - The `.changeset` folder.
 * @returns The text of each changeset. The folder's README is not one.
 */
const readChangesets = (changesetDir: string) =>
  fs.existsSync(changesetDir)
    ? fs
        .readdirSync(changesetDir)
        .filter((file) => file.endsWith(".md") && file !== "README.md")
        .sort()
        .map((file) => fs.readFileSync(path.join(changesetDir, file), "utf8"))
    : [];

/**
 * Writes a docs page for each package's `CHANGELOG.md`, and an index page that
 * lists them, into `docs/changelog`, which is gitignored and never edited by
 * hand. It works the way `docusaurus-plugin-typedoc` does for the API reference: the pages are
 * written when the plugin is created, which is before the docs plugin reads
 * the `docs` folder, and the folder is emptied first so a package that is no
 * longer listed leaves no page behind.
 *
 * The changelogs are written by Changesets, so the plugin only reshapes them
 * for the site (see `transform.ts`). A package without a `CHANGELOG.md`, such
 * as one that has never been released, gets no page.
 *
 * @param options - See {@link ChangelogPluginOptions}.
 * @returns A plugin factory for the site config.
 */
export const changelogPlugin =
  (options: ChangelogPluginOptions) =>
  (context: LoadContext): Plugin => {
    const { siteDir, siteConfig } = context;
    const repoRoot = path.resolve(siteDir, "..");
    const outDir = path.join(siteDir, CHANGELOG_DIR);
    const links = {
      repository: `https://github.com/${siteConfig.organizationName}/${siteConfig.projectName}`,
      revision: readGitRevision(siteDir),
    };

    fs.rmSync(outDir, { recursive: true, force: true });
    fs.mkdirSync(outDir, { recursive: true });

    const changesets = options.includeUnreleased
      ? readChangesets(path.join(repoRoot, ".changeset"))
      : [];
    const written: ChangelogPackage[] = [];

    for (const pkg of options.packages) {
      const source = path.join(
        repoRoot,
        "packages",
        pkg.folder,
        "CHANGELOG.md"
      );
      if (!fs.existsSync(source)) {
        console.warn(`[changelog] ${source} not found, skipping ${pkg.name}.`);
        continue;
      }
      const versions = parseChangelog(fs.readFileSync(source, "utf8"));
      fs.writeFileSync(
        path.join(outDir, `${pkg.slug}.md`),
        renderChangelogPage(
          pkg,
          versions,
          links,
          changesets.flatMap((source) => parseChangeset(source, pkg.name) ?? [])
        )
      );
      written.push(pkg);
    }

    if (written.length > 0) {
      fs.writeFileSync(
        path.join(outDir, "index.md"),
        renderChangelogIndex(written)
      );
    }

    return { name: "hookify-changelog" };
  };
