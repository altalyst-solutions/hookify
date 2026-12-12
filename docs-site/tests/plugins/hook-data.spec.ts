import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  hookCatalogPlugin,
  hookSizesPlugin,
  readHookCatalog,
} from "../../plugins/hook-data";

let dir: string;

beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "hook-catalog-"));
});

afterEach(() => {
  fs.rmSync(dir, { recursive: true, force: true });
});

/**
 * Runs a plugin's `contentLoaded` step with a fake site folder.
 *
 * @param plugin - The plugin factory.
 * @returns What the plugin passed to `setGlobalData`.
 */
const globalDataOf = async (
  plugin: typeof hookCatalogPlugin
): Promise<unknown> => {
  const setGlobalData = vi.fn();
  await plugin({ siteDir: dir } as never).contentLoaded?.({
    actions: { setGlobalData },
  } as never);
  return setGlobalData.mock.calls[0][0];
};

/**
 * Writes a hook page.
 *
 * @param file - The file name.
 * @param frontMatter - The lines between the `---` lines.
 */
const page = (file: string, frontMatter: string): void => {
  fs.writeFileSync(
    path.join(dir, file),
    `---\n${frontMatter}\n---\n\n# Body\n`
  );
};

describe("readHookCatalog", () => {
  it("reads the name, description and category of each page", () => {
    page(
      "use-toggle-state.mdx",
      [
        "title: useToggleState",
        "description: Toggles a boolean.",
        "category: state",
      ].join("\n")
    );

    expect(readHookCatalog(dir)).toEqual([
      {
        name: "useToggleState",
        docId: "hooks/use-toggle-state",
        description: "Toggles a boolean.",
        category: "state",
      },
    ]);
  });

  it("removes the quotes around a quoted value", () => {
    page(
      "use-a.mdx",
      [
        "title: useA",
        'description: "Does a thing: with a colon."',
        "category: 'timing'",
      ].join("\n")
    );

    const [hook] = readHookCatalog(dir);

    expect(hook.description).toBe("Does a thing: with a colon.");
    expect(hook.category).toBe("timing");
  });

  it("sorts the hooks by name", () => {
    for (const name of ["useB", "useA", "useC"]) {
      page(
        `${name}.mdx`,
        `title: ${name}\ndescription: Does ${name}.\ncategory: state`
      );
    }

    expect(readHookCatalog(dir).map((hook) => hook.name)).toEqual([
      "useA",
      "useB",
      "useC",
    ]);
  });

  it("skips deprecated pages, pages missing a field and other files", () => {
    page(
      "use-old.mdx",
      "title: useOld\ndescription: Old.\ncategory: state\ndeprecated: true"
    );
    page("use-no-category.mdx", "title: useNoCategory\ndescription: Text.");
    page("use-no-title.mdx", "description: Text.\ncategory: state");
    fs.writeFileSync(path.join(dir, "notes.md"), "---\ntitle: x\n---\n");
    fs.writeFileSync(path.join(dir, "use-bare.mdx"), "# No front matter\n");

    expect(readHookCatalog(dir)).toEqual([]);
  });

  it("keeps a page whose deprecated flag is false", () => {
    page(
      "use-new.mdx",
      "title: useNew\ndescription: New.\ncategory: dom\ndeprecated: false"
    );

    expect(readHookCatalog(dir)).toHaveLength(1);
  });
});

describe("hookCatalogPlugin", () => {
  it("exposes the catalog of the site's docs/hooks folder", async () => {
    fs.mkdirSync(path.join(dir, "docs/hooks"), { recursive: true });
    fs.writeFileSync(
      path.join(dir, "docs/hooks/use-a.mdx"),
      "---\ntitle: useA\ndescription: Does a.\ncategory: state\n---\n"
    );

    expect(await globalDataOf(hookCatalogPlugin)).toEqual({
      hooks: [
        {
          name: "useA",
          docId: "hooks/use-a",
          description: "Does a.",
          category: "state",
        },
      ],
    });
  });
});

describe("hookSizesPlugin", () => {
  it("exposes the generated sizes", async () => {
    fs.mkdirSync(path.join(dir, "src/data"), { recursive: true });
    fs.writeFileSync(
      path.join(dir, "src/data/hook-sizes.json"),
      JSON.stringify({ bundle: 8700, hooks: { useA: 126 } })
    );

    expect(await globalDataOf(hookSizesPlugin)).toEqual({
      bundle: 8700,
      hooks: { useA: 126 },
    });
  });

  it("exposes no sizes when they were not generated", async () => {
    expect(await globalDataOf(hookSizesPlugin)).toEqual({ hooks: {} });
  });
});
