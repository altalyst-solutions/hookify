import { describe, expect, it } from "vitest";

import { remarkTableAnchors } from "../../plugins/remark-table-anchors";

/** The shape the plugin reads and changes. */
interface Node {
  type: string;
  name?: string;
  attributes?: { type: string; name?: string; value?: unknown }[];
  children?: Node[];
}

/**
 * Builds a JSX element node.
 *
 * @param name - The tag name.
 * @param attributes - The names of its attributes.
 * @param children - Its children.
 * @returns A text-level MDX JSX element.
 */
const jsx = (
  name: string,
  attributes: string[],
  children: Node[] = []
): Node => ({
  type: "mdxJsxTextElement",
  name,
  attributes: attributes.map((attribute) => ({
    type: "mdxJsxAttribute",
    name: attribute,
    value: "x",
  })),
  children,
});

const API_PAGE = "/repo/docs-site/docs/api/interfaces/Foo.md";

describe("remarkTableAnchors", () => {
  it("renames an empty anchor with only an id, at any depth", () => {
    const anchor = jsx("a", ["id"]);
    const tree: Node = {
      type: "root",
      children: [
        {
          type: "table",
          children: [{ type: "tableRow", children: [anchor] }],
        },
      ],
    };

    remarkTableAnchors()(tree, { path: API_PAGE });

    expect(anchor.name).toBe("TableAnchor");
  });

  it("keeps anchors that have a link, content or other attributes", () => {
    const withHref = jsx("a", ["href"]);
    const withContent = jsx("a", ["id"], [{ type: "text" }]);
    const withTwo = jsx("a", ["id", "className"]);
    const otherTag = jsx("span", ["id"]);
    const tree: Node = {
      type: "root",
      children: [withHref, withContent, withTwo, otherTag],
    };

    remarkTableAnchors()(tree, { path: API_PAGE });

    expect(
      [withHref, withContent, withTwo, otherTag].map((n) => n.name)
    ).toEqual(["a", "a", "a", "span"]);
  });

  it("only changes the generated API pages", () => {
    const anchor = jsx("a", ["id"]);
    const tree: Node = { type: "root", children: [anchor] };

    remarkTableAnchors()(tree, { path: "/repo/docs-site/docs/testing.md" });
    remarkTableAnchors()(tree, {});

    expect(anchor.name).toBe("a");
  });
});
