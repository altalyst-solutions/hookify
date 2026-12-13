// @ts-check
import { ReflectionKind } from "typedoc";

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
 * Joins lists of tokens with a separator.
 *
 * @param {Token[][]} lists - The lists to join.
 * @param {string} separator - What goes between two lists.
 * @returns {Token[]} The joined tokens.
 */
export const join = (lists, separator) =>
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
export const parameterTokens = (parameter) => [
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
export const typeParameterTokens = (typeParameters) =>
  (typeParameters ?? []).map((parameter) => [
    parameter.name,
    ...(parameter.type ? [" extends ", ...typeTokens(parameter.type)] : []),
    ...(parameter.default ? [" = ", ...typeTokens(parameter.default)] : []),
  ]);
