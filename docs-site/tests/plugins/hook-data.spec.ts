import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  buildHookData,
  type DocLike,
  hookDataPlugin,
} from "../../plugins/hook-data";

/**
 * Builds a fake doc.
 *
 * @param id - The doc id, such as `hooks/use-a`.
 * @param title - The page title.
 * @param frontMatter - The page's front matter.
 * @returns The doc.
 */
const doc = (
  id: string,
  title: string,
  frontMatter: Record<string, unknown> = {
    description: `Does ${title}.`,
    category: "state",
  }
): DocLike => ({
  id,
  title,
  sourceDirName: id.split("/").slice(0, -1).join("/"),
  frontMatter,
});

describe("buildHookData", () => {
  it("lists the hooks with their front matter, sorted by name", () => {
    const data = buildHookData([
      doc("hooks/use-b", "useB", { description: "B.", category: "dom" }),
      doc("hooks/use-a", "useA", { description: "A.", category: "state" }),
    ]);

    expect(data.hooks).toEqual([
      {
        name: "useA",
        docId: "hooks/use-a",
        description: "A.",
        category: "state",
        deprecated: false,
      },
      {
        name: "useB",
        docId: "hooks/use-b",
        description: "B.",
        category: "dom",
        deprecated: false,
      },
    ]);
  });

  it("adds the size of each hook and of the whole package", () => {
    const data = buildHookData(
      [doc("hooks/use-a", "useA"), doc("hooks/use-b", "useB")],
      { bundle: 8700, hooks: { useA: 126 } }
    );

    expect(data.bundle).toBe(8700);
    expect(data.hooks[0].size).toBe(126);
    expect(data.hooks[1]).not.toHaveProperty("size");
  });

  it("leaves sizes out when they were not generated", () => {
    const data = buildHookData([doc("hooks/use-a", "useA")]);

    expect(data).not.toHaveProperty("bundle");
    expect(data.hooks[0]).not.toHaveProperty("size");
  });

  it("keeps deprecated hooks and marks them", () => {
    const data = buildHookData([
      doc("hooks/use-old", "useOld", {
        description: "Old.",
        category: "timing",
        deprecated: true,
      }),
      doc("hooks/use-new", "useNew", {
        description: "New.",
        category: "timing",
        deprecated: false,
      }),
    ]);

    expect(data.hooks.map((hook) => [hook.name, hook.deprecated])).toEqual([
      ["useNew", false],
      ["useOld", true],
    ]);
  });

  it("skips pages outside docs/hooks and pages without a description or category", () => {
    const data = buildHookData([
      doc("testing", "Testing"),
      doc("api/functions/useA", "useA"),
      doc("hooks/use-no-category", "useNoCategory", { description: "x." }),
      doc("hooks/use-no-description", "useNoDescription", {
        category: "state",
      }),
      doc("hooks/use-bad", "useBad", { description: 1, category: ["state"] }),
    ]);

    expect(data.hooks).toEqual([]);
  });
});

describe("hookDataPlugin", () => {
  let siteDir: string;

  beforeEach(() => {
    siteDir = fs.mkdtempSync(path.join(os.tmpdir(), "hook-data-"));
  });

  afterEach(() => {
    fs.rmSync(siteDir, { recursive: true, force: true });
  });

  /**
   * Runs the plugin's `allContentLoaded` step.
   *
   * @param docs - The docs of the docs plugin, or `undefined` for a site where
   *   that plugin loaded nothing.
   * @returns What the plugin passed to `setGlobalData`.
   */
  const publish = async (docs?: DocLike[]): Promise<unknown> => {
    const setGlobalData = vi.fn();
    await hookDataPlugin({ siteDir } as never).allContentLoaded?.({
      allContent: docs
        ? {
            "docusaurus-plugin-content-docs": {
              default: { loadedVersions: [{ docs }] },
            },
          }
        : {},
      actions: { setGlobalData },
    } as never);
    return setGlobalData.mock.calls[0][0];
  };

  it("publishes the hooks of the docs plugin with the generated sizes", async () => {
    fs.mkdirSync(path.join(siteDir, "src/data"), { recursive: true });
    fs.writeFileSync(
      path.join(siteDir, "src/data/hook-sizes.json"),
      JSON.stringify({ bundle: 8700, hooks: { useA: 126 } })
    );

    expect(await publish([doc("hooks/use-a", "useA")])).toEqual({
      bundle: 8700,
      hooks: [
        {
          name: "useA",
          docId: "hooks/use-a",
          description: "Does useA.",
          category: "state",
          deprecated: false,
          size: 126,
        },
      ],
    });
  });

  it("publishes the hooks without sizes when none were generated", async () => {
    const data = (await publish([doc("hooks/use-a", "useA")])) as {
      hooks: unknown[];
    };

    expect(data.hooks).toHaveLength(1);
    expect(data).not.toHaveProperty("bundle");
  });

  it("publishes no hooks when the docs plugin loaded nothing", async () => {
    expect(await publish()).toEqual({ hooks: [] });
  });
});
