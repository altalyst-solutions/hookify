// @ts-check
import { ReflectionKind } from "typedoc";
import { MarkdownTheme, MarkdownThemeContext } from "typedoc-plugin-markdown";

/**
 * The folder of the generated API pages for each kind of symbol that has a
 * page of its own, which is also the second part of its URL.
 *
 * @type {Record<number, string>}
 */
const PAGE_FOLDERS = {
  [ReflectionKind.Class]: "classes",
  [ReflectionKind.Function]: "functions",
  [ReflectionKind.Interface]: "interfaces",
  [ReflectionKind.TypeAlias]: "type-aliases",
  [ReflectionKind.Variable]: "variables",
};

/**
 * The kinds of type that need parentheses when they are the element of an
 * array type, such as `(A | B)[]`.
 */
const NEEDS_PARENTHESES = new Set([
  "union",
  "intersection",
  "conditional",
  "typeOperator",
  "reflection",
]);

/**
 * A piece of a signature: plain text, or text that links to an API page.
 *
 * @typedef {string | { t: string, h: string }} Token
 */

/**
 * Finds the URL of the API page of a symbol.
 *
 * @param {import("typedoc").Reflection | undefined} reflection - The symbol a
 *   type refers to, when typedoc could resolve it.
 * @returns {string | undefined} The path, such as `/api/interfaces/Foo`, or
 *   `undefined` when the symbol has no page of its own.
 */
const pageUrl = (reflection) => {
  const folder = reflection && PAGE_FOLDERS[reflection.kind];
  return folder ? `/api/${folder}/${reflection.name}` : undefined;
};

/**
 * Removes the markdown backticks typedoc puts around modifiers such as
 * `readonly`, since the component draws them as plain text.
 *
 * @param {string} text - The text with backticks.
 * @returns {string} The text without them.
 */
const unquote = (text) => text.replaceAll("`", "");

/**
 * Joins lists of tokens with a separator.
 *
 * @param {Token[][]} lists - The lists to join.
 * @param {string} separator - What goes between two lists.
 * @returns {Token[]} The joined tokens.
 */
const join = (lists, separator) =>
  lists.flatMap((list, index) => (index === 0 ? list : [separator, ...list]));

/**
 * Turns a type into tokens, linking the references that have an API page.
 * Types this does not handle are written with typedoc's own text, so a
 * signature never loses information, it only loses the links.
 *
 * @param {import("typedoc").SomeType} type - The type to write.
 * @returns {Token[]} The tokens.
 */
export const typeTokens = (type) => {
  switch (type.type) {
    case "intrinsic":
      return [type.name];
    case "literal":
      return [type.toString()];
    case "reference": {
      const href = pageUrl(type.reflection);
      const head = [href ? { t: type.name, h: href } : type.name];
      return type.typeArguments?.length
        ? [...head, "<", ...join(type.typeArguments.map(typeTokens), ", "), ">"]
        : head;
    }
    case "array": {
      const element = typeTokens(type.elementType);
      return NEEDS_PARENTHESES.has(type.elementType.type)
        ? ["(", ...element, ")[]"]
        : [...element, "[]"];
    }
    case "union":
      return join(type.types.map(typeTokens), " | ");
    case "intersection":
      return join(type.types.map(typeTokens), " & ");
    case "tuple":
      return ["[", ...join(type.elements.map(typeTokens), ", "), "]"];
    case "namedTupleMember":
      return [
        `${type.name}${type.isOptional ? "?" : ""}: `,
        ...typeTokens(type.element),
      ];
    case "optional":
      return [...typeTokens(type.elementType), "?"];
    case "rest":
      return ["...", ...typeTokens(type.elementType)];
    case "typeOperator":
      return [`${type.operator} `, ...typeTokens(type.target)];
    case "reflection": {
      const signatures = type.declaration.signatures;
      const isFunction = signatures?.length === 1 && !type.declaration.children;
      const typeParameters = typeParameterTokens(
        signatures?.[0]?.typeParameters
      );
      return isFunction
        ? [
            ...(typeParameters.length > 0
              ? ["<", ...join(typeParameters, ", "), ">"]
              : []),
            "(",
            ...join(signatures[0].parameters?.map(parameterTokens) ?? [], ", "),
            ") => ",
            ...(signatures[0].type ? typeTokens(signatures[0].type) : ["void"]),
          ]
        : [type.toString()];
    }
    default:
      return [type.toString()];
  }
};

/**
 * Turns a parameter into tokens, such as `options?: Options`.
 *
 * @param {import("typedoc").ParameterReflection} parameter - The parameter.
 * @returns {Token[]} The tokens.
 */
const parameterTokens = (parameter) => [
  `${parameter.flags.isRest ? "..." : ""}${parameter.name}${
    parameter.flags.isOptional || parameter.defaultValue ? "?" : ""
  }: `,
  ...(parameter.type ? typeTokens(parameter.type) : ["unknown"]),
];

/**
 * Turns the type parameters of a symbol into one list of tokens per
 * parameter, such as `T extends string = string`.
 *
 * @param {import("typedoc").TypeParameterReflection[] | undefined} typeParameters
 *   - The type parameters.
 * @returns {Token[][]} The tokens of each type parameter.
 */
const typeParameterTokens = (typeParameters) =>
  (typeParameters ?? []).map((parameter) => [
    parameter.name,
    ...(parameter.type ? [" extends ", ...typeTokens(parameter.type)] : []),
    ...(parameter.default ? [" = ", ...typeTokens(parameter.default)] : []),
  ]);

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
