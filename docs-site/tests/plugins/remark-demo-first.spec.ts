import { describe, expect, it } from "vitest";

import { remarkDemoFirst } from "../../plugins/remark-demo-first";

/** The shape the plugin reads. */
interface Node {
  type: string;
  depth?: number;
  value?: string;
  children?: Node[];
}

/**
 * Builds a heading node.
 *
 * @param depth - The heading level.
 * @param text - The heading text.
 * @returns A heading node.
 */
const heading = (depth: number, text: string): Node => ({
  type: "heading",
  depth,
  children: [{ type: "text", value: text }],
});

/**
 * Builds a paragraph node.
 *
 * @param text - The paragraph text, which identifies it in assertions.
 * @returns A paragraph node.
 */
const paragraph = (text: string): Node => ({
  type: "paragraph",
  children: [{ type: "text", value: text }],
});

/**
 * Lists a tree's top-level nodes as short labels.
 *
 * @param tree - The tree.
 * @returns `h2:Text` for level 2 headings and `p:Text` for paragraphs.
 */
const outline = (tree: Node): string[] =>
  (tree.children ?? []).map((node) =>
    node.type === "heading"
      ? `h${node.depth}:${node.children?.[0].value}`
      : `p:${node.children?.[0].value}`
  );

const HOOK_PAGE = "/repo/docs-site/docs/hooks/use-x.mdx";

/**
 * Builds a typical hook page: an introduction, then the sections in the
 * documented order.
 *
 * @returns The tree.
 */
const hookPage = (): Node => ({
  type: "root",
  children: [
    paragraph("intro"),
    heading(2, "When to use it"),
    paragraph("uses"),
    heading(2, "Demo"),
    paragraph("demo body"),
    heading(3, "Demo detail"),
    heading(2, "Signature"),
    paragraph("signature"),
  ],
});

describe("remarkDemoFirst", () => {
  it("moves the Demo section in front of the first section", () => {
    const tree = hookPage();

    remarkDemoFirst()(tree, { path: HOOK_PAGE });

    expect(outline(tree)).toEqual([
      "p:intro",
      "h2:Demo",
      "p:demo body",
      "h3:Demo detail",
      "h2:When to use it",
      "p:uses",
      "h2:Signature",
      "p:signature",
    ]);
  });

  it("moves a Demo section that is the last section", () => {
    const tree: Node = {
      type: "root",
      children: [
        paragraph("intro"),
        heading(2, "Usage"),
        heading(2, "Demo"),
        paragraph("demo body"),
      ],
    };

    remarkDemoFirst()(tree, { path: HOOK_PAGE });

    expect(outline(tree)).toEqual([
      "p:intro",
      "h2:Demo",
      "p:demo body",
      "h2:Usage",
    ]);
  });

  it("accepts Windows path separators", () => {
    const tree = hookPage();

    remarkDemoFirst()(tree, {
      path: "C:\\repo\\docs-site\\docs\\hooks\\use-x.mdx",
    });

    expect(outline(tree)[1]).toBe("h2:Demo");
  });

  it("leaves a page without a Demo section as written", () => {
    const tree: Node = {
      type: "root",
      children: [paragraph("intro"), heading(2, "Signature")],
    };
    const before = outline(tree);

    remarkDemoFirst()(tree, { path: HOOK_PAGE });

    expect(outline(tree)).toEqual(before);
  });

  it("leaves a page whose Demo is already the first section", () => {
    const tree: Node = {
      type: "root",
      children: [heading(2, "Demo"), heading(2, "Signature")],
    };
    const before = outline(tree);

    remarkDemoFirst()(tree, { path: HOOK_PAGE });

    expect(outline(tree)).toEqual(before);
  });

  it("leaves pages outside docs/hooks alone", () => {
    const tree = hookPage();
    const before = outline(tree);

    remarkDemoFirst()(tree, { path: "/repo/docs-site/docs/testing.md" });
    remarkDemoFirst()(tree, {});

    expect(outline(tree)).toEqual(before);
  });

  it("copes with a heading that has no children and a tree that has none", () => {
    const emptyHeading: Node = {
      type: "root",
      children: [{ type: "heading", depth: 2 }, heading(2, "Demo")],
    };
    const emptyTree: Node = { type: "root" };

    remarkDemoFirst()(emptyHeading, { path: HOOK_PAGE });
    remarkDemoFirst()(emptyTree, { path: HOOK_PAGE });

    expect(outline(emptyHeading)).toEqual(["h2:Demo", "h2:undefined"]);
    expect(emptyTree).toEqual({ type: "root" });
  });
});
