import fs from "node:fs";
import path from "node:path";

import type { LoadContext, Plugin } from "@docusaurus/types";

import type { CatalogHook, HookSizeData } from "../src/lib/hook-data";

/**
 * Reads a single-line scalar from a page's front matter.
 *
 * @param frontMatter - The text between the `---` lines.
 * @param key - The key to read.
 * @returns The value without surrounding quotes, or `undefined`.
 */
const readScalar = (frontMatter: string, key: string): string | undefined => {
  const match = new RegExp(`^${key}:\\s*(.+)$`, "m").exec(frontMatter);
  return match?.[1].trim().replace(/^(["'])(.*)\1$/, "$2");
};

/**
 * Builds the list of non-deprecated hooks from the hook pages' front matter.
 * The homepage uses it to group hooks by category.
 *
 * @param hooksDir - The folder holding the `use-x.mdx` pages.
 * @returns The hooks, sorted by name.
 */
export const readHookCatalog = (hooksDir: string): CatalogHook[] =>
  fs
    .readdirSync(hooksDir)
    .filter((file) => file.endsWith(".mdx"))
    .flatMap((file) => {
      const source = fs.readFileSync(path.join(hooksDir, file), "utf8");
      const frontMatter = /^---\n([\s\S]*?)\n---/.exec(source)?.[1] ?? "";
      const name = readScalar(frontMatter, "title");
      const description = readScalar(frontMatter, "description");
      const category = readScalar(frontMatter, "category");
      if (
        !name ||
        !description ||
        !category ||
        readScalar(frontMatter, "deprecated") === "true"
      ) {
        return [];
      }
      return [
        {
          name,
          docId: `hooks/${file.replace(/\.mdx$/, "")}`,
          description,
          category,
        },
      ];
    })
    .sort((a, b) => a.name.localeCompare(b.name));

/**
 * Exposes each hook's name, description and category, read from the hook
 * pages' front matter, to the browser as global data. The homepage, the
 * related hooks, the API page header and the hooks index read it.
 *
 * @param context - The site context, which gives the site folder.
 * @returns The plugin.
 */
export const hookCatalogPlugin = (context: LoadContext): Plugin => ({
  name: "hookify-hook-catalog",
  async contentLoaded({ actions }) {
    actions.setGlobalData({
      hooks: readHookCatalog(path.join(context.siteDir, "docs/hooks")),
    });
  },
});

/**
 * Exposes the gzipped sizes written by `.github/scripts/generate-hook-sizes.mjs`
 * (run by `pnpm docs:build`) to the browser as global data. When the file is
 * missing, for example in plain `docs:dev` or a build of an older release, the
 * data is empty and the site simply shows no sizes.
 *
 * @param context - The site context, which gives the site folder.
 * @returns The plugin.
 */
export const hookSizesPlugin = (context: LoadContext): Plugin => ({
  name: "hookify-hook-sizes",
  async contentLoaded({ actions }) {
    const file = path.join(context.siteDir, "src/data/hook-sizes.json");
    const data: HookSizeData = fs.existsSync(file)
      ? JSON.parse(fs.readFileSync(file, "utf8"))
      : { hooks: {} };
    actions.setGlobalData(data);
  },
});
