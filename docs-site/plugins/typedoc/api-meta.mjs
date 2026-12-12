// @ts-check
import { Comment, ReflectionKind } from "typedoc";
import { MarkdownPageEvent } from "typedoc-plugin-markdown";

/**
 * The name the API page header uses for each kind of symbol.
 *
 * @type {Record<number, string>}
 */
const KIND_NAMES = {
  [ReflectionKind.Function]: "function",
  [ReflectionKind.Interface]: "interface",
  [ReflectionKind.TypeAlias]: "type-alias",
  [ReflectionKind.Variable]: "variable",
  [ReflectionKind.Class]: "class",
};

/**
 * Finds the `@deprecated` text of a symbol. Functions keep their comment on
 * the signature rather than on the declaration, so both are searched.
 *
 * @param {import("typedoc").DeclarationReflection} model - The symbol.
 * @returns {string | undefined} The text of the tag, or `undefined` when the
 *   symbol is not deprecated.
 */
const findDeprecation = (model) => {
  const comments = [
    model.comment,
    ...(model.signatures ?? []).map((signature) => signature.comment),
  ];
  for (const comment of comments) {
    const tag = comment?.getTag("@deprecated");
    if (tag) {
      return Comment.combineDisplayParts(tag.content).trim();
    }
  }
  return undefined;
};

/**
 * Finds the link to the line a symbol is defined on.
 *
 * @param {import("typedoc").DeclarationReflection} model - The symbol.
 * @returns {string | undefined} The URL built from `sourceLinkTemplate`.
 */
const findSourceUrl = (model) =>
  model.sources?.[0]?.url ?? model.signatures?.[0]?.sources?.[0]?.url;

/**
 * Writes a front matter block as YAML. Strings are written as JSON strings,
 * which YAML reads the same way, so quotes and line breaks need no escaping.
 *
 * @param {Record<string, string | undefined>} values - The keys and values.
 * @returns {string} The block, including the `---` lines.
 */
const toFrontMatter = (values) => {
  const lines = Object.entries(values)
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => `${key}: ${JSON.stringify(value)}`);
  return `---\n${lines.join("\n")}\n---\n\n`;
};

/**
 * Typedoc plugin that adds what the API page header and the deprecation
 * banner need to the front matter of every generated page: the kind of symbol,
 * the link to its source and its `@deprecated` text. The docs site reads these
 * with `useDoc().frontMatter`, the same way the hook pages read theirs.
 *
 * The front matter is added when the page is finished, because the markdown
 * plugin does not write the `frontmatter` of a page by itself.
 *
 * @param {import("typedoc").Application} app - The typedoc application.
 */
export const load = (app) => {
  app.renderer.on(MarkdownPageEvent.END, (page) => {
    const model =
      /** @type {import("typedoc").DeclarationReflection | undefined} */ (
        page.model
      );
    const contents = page.contents ?? "";
    const kind = model && KIND_NAMES[model.kind];
    if (!model || !kind || contents.startsWith("---")) {
      return;
    }

    page.contents =
      toFrontMatter({
        apiKind: kind,
        apiSource: findSourceUrl(model),
        apiDeprecated: findDeprecation(model),
      }) + contents;
  });
};
