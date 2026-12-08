import fs from "node:fs";
import path from "node:path";

/** One hook as shown in the homepage category browser. */
export interface CatalogHook {
  /** The hook name, such as `useToggleState`. */
  name: string;
  /** The id of its docs page, such as `hooks/use-toggle-state`. */
  docId: string;
  /** The one-sentence description from the page's front matter. */
  description: string;
  /** The category from the page's front matter, such as `state`. */
  category: string;
}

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
