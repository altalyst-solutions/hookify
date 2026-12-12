import fs from "node:fs";
import path from "node:path";

import type { LoadedContent } from "@docusaurus/plugin-content-docs";
import type { LoadContext, Plugin } from "@docusaurus/types";

import type { HookData, HookSizeFile } from "../src/lib/hook-data";

/** The name of the docs plugin, under which its content is loaded. */
const DOCS_PLUGIN = "docusaurus-plugin-content-docs";

/** The part of a loaded doc this plugin reads. */
export interface DocLike {
  /** The doc id, such as `hooks/use-toggle-state`. */
  id: string;
  /** The page title, which is the hook name on a hook page. */
  title: string;
  /** The folder of the page, relative to the docs folder. */
  sourceDirName: string;
  /** The parsed front matter of the page. */
  frontMatter: Record<string, unknown>;
}

/**
 * Builds what the browser needs to know about each hook from the front matter
 * of the pages in `docs/hooks`, and their gzipped sizes when those were
 * generated. Pages without a description or a category are left out, which
 * `.github/scripts/check-hook-frontmatter.mjs` prevents in practice.
 *
 * @param docs - The docs the docs plugin loaded.
 * @param sizes - The contents of the generated sizes file, if there is one.
 * @returns The hooks, sorted by name, and the size of the whole package.
 */
export const buildHookData = (
  docs: DocLike[],
  sizes?: HookSizeFile
): HookData => ({
  hooks: docs
    .filter((doc) => doc.sourceDirName === "hooks")
    .flatMap((doc) => {
      const { description, category, deprecated } = doc.frontMatter;
      if (typeof description !== "string" || typeof category !== "string") {
        return [];
      }
      const size = sizes?.hooks[doc.title];
      return [
        {
          name: doc.title,
          docId: doc.id,
          description,
          category,
          deprecated: deprecated === true,
          ...(size !== undefined && { size }),
        },
      ];
    })
    .sort((a, b) => a.name.localeCompare(b.name)),
  ...(sizes?.bundle !== undefined && { bundle: sizes.bundle }),
});

/**
 * Publishes each hook's name, description, category and gzipped size to the
 * browser as global data. The homepage, the hook pages, the API page header
 * and the hooks index read it through `src/data/hook-data.ts`.
 *
 * The sizes are written by `.github/scripts/generate-hook-sizes.mjs`, which
 * `pnpm docs:build` runs. When the file is missing, for example in plain
 * `docs:dev` or a build of an older release, the data has no sizes and the
 * site simply shows none.
 *
 * @param context - The site context, which gives the site folder.
 * @returns The plugin.
 */
export const hookDataPlugin = (context: LoadContext): Plugin => ({
  name: "hookify-hook-data",
  async allContentLoaded({ allContent, actions }) {
    const docs =
      (allContent[DOCS_PLUGIN]?.default as LoadedContent | undefined)
        ?.loadedVersions[0]?.docs ?? [];
    const file = path.join(context.siteDir, "src/data/hook-sizes.json");
    const sizes: HookSizeFile | undefined = fs.existsSync(file)
      ? JSON.parse(fs.readFileSync(file, "utf8"))
      : undefined;

    actions.setGlobalData(buildHookData(docs, sizes));
  },
});
