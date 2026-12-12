/** The part of an mdast node this plugin reads and changes. */
interface MdastNode {
  /** The node type, such as `mdxJsxTextElement`. */
  type: string;
  /** The tag name, on JSX elements. */
  name?: string;
  /** The attributes, on JSX elements. */
  attributes?: { type: string; name?: string; value?: unknown }[];
  /** The child nodes. */
  children?: MdastNode[];
}

/** The part of the file this plugin reads. */
interface VFileLike {
  /** The absolute path of the page being compiled. */
  path?: string;
}

/**
 * Visits every node of a tree.
 *
 * @param node - The node to start from.
 * @param callback - Called with each node, parents before their children.
 */
const walk = (node: MdastNode, callback: (node: MdastNode) => void): void => {
  callback(node);
  node.children?.forEach((child) => walk(child, callback));
};

/**
 * Turns the empty `<a id="...">` anchors in the generated API reference into
 * the `TableAnchor` component. The reference puts one in each table row so
 * other pages can link to a property, but MDX only maps links written in
 * markdown to Docusaurus components, so a plain `<a>` is never seen by the
 * broken link checker and every link to a property was reported as broken.
 *
 * @returns A remark transformer.
 */
export const remarkTableAnchors = () => (tree: MdastNode, file: VFileLike) => {
  if (!file.path?.replace(/\\/g, "/").includes("/docs/api/")) {
    return;
  }

  walk(tree, (node) => {
    const isEmptyAnchor =
      node.type === "mdxJsxTextElement" &&
      node.name === "a" &&
      (node.children ?? []).length === 0 &&
      node.attributes?.length === 1 &&
      node.attributes[0].name === "id";

    if (isEmptyAnchor) {
      node.name = "TableAnchor";
    }
  });
};
