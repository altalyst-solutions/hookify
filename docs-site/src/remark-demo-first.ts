/** The part of an mdast node this plugin reads. */
interface MdastNode {
  /** The node type, such as `heading` or `text`. */
  type: string;
  /** The heading level, on `heading` nodes. */
  depth?: number;
  /** The text, on `text` nodes. */
  value?: string;
  /** The child nodes. */
  children?: MdastNode[];
}

/** The part of the file this plugin reads. */
interface VFileLike {
  /** The absolute path of the page being compiled. */
  path?: string;
}

/**
 * Reads the text of a heading.
 *
 * @param node - A heading node.
 * @returns The text of its children, such as `Demo`.
 */
const headingText = (node: MdastNode): string =>
  (node.children ?? []).map((child) => child.value ?? "").join("");

/**
 * Whether a node starts a new top-level section.
 *
 * @param node - A top-level node of the page.
 * @returns True for a level 2 heading.
 */
const isSectionStart = (node: MdastNode): boolean =>
  node.type === "heading" && node.depth === 2;

/**
 * Shows the live demo of a hook right after its introduction. Contributors
 * keep writing the pages in the documented order (introduction, use cases,
 * demo, signature, ...), and this plugin moves the `## Demo` section in front
 * of the first `##` section while the page is compiled, so the demo is the
 * first thing a reader sees. Pages without a demo, and pages outside
 * `docs/hooks`, are left as they are.
 *
 * It runs before the default plugins, so the table of contents and the heading
 * ids follow the new order.
 *
 * @returns A remark transformer.
 */
export const remarkDemoFirst = () => (tree: MdastNode, file: VFileLike) => {
  if (!file.path?.replace(/\\/g, "/").includes("/docs/hooks/")) {
    return;
  }

  const nodes = tree.children ?? [];
  const firstSection = nodes.findIndex(isSectionStart);
  const demoStart = nodes.findIndex(
    (node) => isSectionStart(node) && headingText(node) === "Demo"
  );

  if (firstSection === -1 || demoStart === -1 || demoStart === firstSection) {
    return;
  }

  const next = nodes.findIndex(
    (node, index) => index > demoStart && isSectionStart(node)
  );
  const demoEnd = next === -1 ? nodes.length : next;
  const demo = nodes.slice(demoStart, demoEnd);

  tree.children = [
    ...nodes.slice(0, firstSection),
    ...demo,
    ...nodes.slice(firstSection, demoStart),
    ...nodes.slice(demoEnd),
  ];
};
