// @ts-check
import { ReflectionKind } from "typedoc";
import { MarkdownTheme, MarkdownThemeContext } from "typedoc-plugin-markdown";

import {
  parameterTokens,
  typeParameterTokens,
  typeTokens,
} from "./type-tokens.mjs";

/**
 * Removes the markdown backticks typedoc puts around modifiers such as
 * `readonly`, since the component draws them as plain text.
 *
 * @param {string} text - The text with backticks.
 * @returns {string} The text without them.
 */
const unquote = (text) => text.replaceAll("`", "");

/**
 * Writes the component that shows a signature, as the text that goes into the
 * markdown page. The data is JSON, which is also a valid JavaScript expression
 * for the MDX attribute.
 *
 * @param {object} data - What the `ApiSignature` component draws.
 * @returns {string} The MDX element, followed by a blank line.
 */
const component = (data) => `<ApiSignature data={${JSON.stringify(data)}} />\n`;

/**
 * Builds the context that renders the pages, with the signature of a function
 * or of a constant or type alias drawn by the `ApiSignature` component, so the
 * types in it link to their own pages. Every other partial, and every
 * signature this cannot describe, keeps the default markdown.
 */
class HookifyThemeContext extends MarkdownThemeContext {
  /**
   * Creates the context and replaces the two signature partials.
   *
   * @param {ConstructorParameters<typeof MarkdownThemeContext>} args - The
   *   arguments of the default context.
   */
  constructor(...args) {
    super(...args);

    const signatureTitle = this.partials.signatureTitle;
    const declarationTitle = this.partials.declarationTitle;

    this.partials.signatureTitle = (model, options) => {
      try {
        if (!this.options.getValue("useCodeBlocks") || options?.accessor) {
          return signatureTitle(model, options);
        }
        const parent = model.parent;
        const isGroupKind = this.helpers.isGroupKind(parent);
        const keyword = isGroupKind
          ? this.helpers.getKeyword(parent.kind)
          : undefined;
        const flags = this.helpers.getReflectionFlags(parent?.flags ?? {});
        const hasName = !["__call", "__type"].includes(model.name);
        const isConstructor =
          model.kind === ReflectionKind.ConstructorSignature;

        return component({
          kind: "signature",
          prefix: unquote([keyword, flags].filter(Boolean).join(" ")),
          name: hasName
            ? `${isConstructor ? "new " : ""}${model.name}${
                parent?.flags?.isOptional ? "?" : ""
              }`
            : "",
          typeParameters: typeParameterTokens(model.typeParameters),
          parameters: (model.parameters ?? []).map(parameterTokens),
          returns: model.type ? typeTokens(model.type) : [],
        });
      } catch {
        return signatureTitle(model, options);
      }
    };

    this.partials.declarationTitle = (model) => {
      try {
        const kind = model.kind;
        const isPage =
          kind === ReflectionKind.Variable || kind === ReflectionKind.TypeAlias;
        if (!isPage || !this.options.getValue("useCodeBlocks")) {
          return declarationTitle(model);
        }
        const type = model.type;
        if (!type) {
          return declarationTitle(model);
        }
        const hasDefault =
          model.defaultValue &&
          model.defaultValue !== "..." &&
          model.defaultValue !== model.name;

        return component({
          kind: kind === ReflectionKind.TypeAlias ? "type" : "declaration",
          prefix: unquote(
            [
              this.helpers.getReflectionFlags(model.flags),
              this.helpers.getKeyword(kind),
            ]
              .filter(Boolean)
              .join(" ")
          ),
          name: model.name,
          typeParameters: typeParameterTokens(model.typeParameters),
          type: typeTokens(type),
          value: hasDefault ? model.defaultValue : undefined,
        });
      } catch {
        return declarationTitle(model);
      }
    };
  }
}

/** The markdown theme with the signature changes above. */
class HookifyTheme extends MarkdownTheme {
  /**
   * Creates the context for a page.
   *
   * @param {import("typedoc-plugin-markdown").MarkdownPageEvent<import("typedoc").Reflection>} page
   *   - The page being rendered.
   * @returns {HookifyThemeContext} The context.
   */
  getRenderContext(page) {
    return new HookifyThemeContext(this, page, this.application.options);
  }
}

/**
 * Typedoc plugin that registers the `hookify` theme. Select it with the
 * `theme` option.
 *
 * @param {import("typedoc").Application} app - The typedoc application.
 */
export const load = (app) => {
  app.renderer.defineTheme("hookify", HookifyTheme);
};
