import { Comment, ReflectionKind } from "typedoc";
import { MarkdownPageEvent } from "typedoc-plugin-markdown";
import { describe, expect, it } from "vitest";

import { load } from "../src/typedoc-plugin-api-meta.mjs";

/** A page being finished, reduced to what the plugin reads. */
interface Page {
  contents: string;
  model?: object;
}

/**
 * Loads the plugin into a fake typedoc application and returns the handler it
 * registered for the end of a page.
 *
 * @returns A function that finishes a page.
 */
const loadPlugin = (): ((page: Page) => void) => {
  let handler: ((page: Page) => void) | undefined;
  load({
    renderer: {
      on: (event: string, callback: (page: Page) => void) => {
        expect(event).toBe(MarkdownPageEvent.END);
        handler = callback;
      },
    },
  } as never);
  return (page) => handler?.(page);
};

/**
 * Builds a comment that carries a `@deprecated` tag.
 *
 * @param text - The text of the tag.
 * @returns A comment.
 */
const deprecated = (text: string): Comment =>
  new Comment(undefined, [
    {
      tag: "@deprecated",
      content: [{ kind: "text", text }],
    },
  ] as never);

/**
 * Reads the front matter written at the top of a page.
 *
 * @param contents - The page.
 * @returns The `key: value` lines, parsed from JSON values.
 */
const frontMatter = (contents: string): Record<string, string> => {
  const block = /^---\n([\s\S]*?)\n---\n\n/.exec(contents)?.[1] ?? "";
  return Object.fromEntries(
    block
      .split("\n")
      .map((line) => line.split(/: (.*)/s))
      .map(([key, value]) => [key, JSON.parse(value)])
  );
};

describe("typedoc API meta plugin", () => {
  it("writes the kind and source link of a symbol", () => {
    const finish = loadPlugin();
    const page: Page = {
      contents: "# useFoo\n",
      model: {
        kind: ReflectionKind.Function,
        sources: [{ url: "https://example.com/use-foo.ts#L3" }],
      },
    };

    finish(page);

    expect(frontMatter(page.contents)).toEqual({
      apiKind: "function",
      apiSource: "https://example.com/use-foo.ts#L3",
    });
    expect(page.contents.endsWith("# useFoo\n")).toBe(true);
  });

  it("names every kind of symbol that has a page", () => {
    const finish = loadPlugin();
    const kinds: [ReflectionKind, string][] = [
      [ReflectionKind.Function, "function"],
      [ReflectionKind.Interface, "interface"],
      [ReflectionKind.TypeAlias, "type-alias"],
      [ReflectionKind.Variable, "variable"],
      [ReflectionKind.Class, "class"],
    ];

    for (const [kind, name] of kinds) {
      const page: Page = { contents: "x", model: { kind } };
      finish(page);
      expect(frontMatter(page.contents).apiKind).toBe(name);
    }
  });

  it("takes the source and deprecation of a function from its signature", () => {
    const finish = loadPlugin();
    const page: Page = {
      contents: "x",
      model: {
        kind: ReflectionKind.Function,
        signatures: [
          {
            sources: [{ url: "https://example.com/sig.ts#L9" }],
            comment: deprecated("Use `useBar`.\n"),
          },
        ],
      },
    };

    finish(page);

    expect(frontMatter(page.contents)).toEqual({
      apiKind: "function",
      apiSource: "https://example.com/sig.ts#L9",
      apiDeprecated: "Use `useBar`.",
    });
  });

  it("takes the deprecation of a constant from its own comment", () => {
    const finish = loadPlugin();
    const page: Page = {
      contents: "x",
      model: {
        kind: ReflectionKind.Variable,
        comment: deprecated("Renamed."),
      },
    };

    finish(page);

    expect(frontMatter(page.contents).apiDeprecated).toBe("Renamed.");
  });

  it("escapes quotes and line breaks in the values", () => {
    const finish = loadPlugin();
    const page: Page = {
      contents: "x",
      model: {
        kind: ReflectionKind.Variable,
        comment: deprecated('Say "hi"\nthen go.'),
      },
    };

    finish(page);

    expect(frontMatter(page.contents).apiDeprecated).toBe('Say "hi"\nthen go.');
  });

  it("leaves pages that are not a symbol, or that have front matter", () => {
    const finish = loadPlugin();
    const module: Page = {
      contents: "# Module\n",
      model: { kind: ReflectionKind.Module },
    };
    const noModel: Page = { contents: "# Index\n" };
    const done: Page = {
      contents: "---\ntitle: x\n---\n",
      model: { kind: ReflectionKind.Function },
    };

    finish(module);
    finish(noModel);
    finish(done);

    expect(module.contents).toBe("# Module\n");
    expect(noModel.contents).toBe("# Index\n");
    expect(done.contents).toBe("---\ntitle: x\n---\n");
  });
});
