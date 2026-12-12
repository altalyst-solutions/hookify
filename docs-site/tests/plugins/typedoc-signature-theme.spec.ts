import {
  IntrinsicType,
  NamedTupleMember,
  ReflectionKind,
  TupleType,
} from "typedoc";
import { describe, expect, it } from "vitest";

import { typeTokens } from "../../plugins/typedoc/signature-theme.mjs";

/** A piece of a signature: text, or text that links to an API page. */
type Token = string | { t: string; h: string };

/**
 * Calls the tokenizer with a hand-built type, since building real typedoc
 * types needs a whole program.
 *
 * @param type - The fake type.
 * @returns The tokens.
 */
const tokens = (type: object): Token[] => typeTokens(type as never);

/**
 * Joins tokens into the text a reader sees.
 *
 * @param list - The tokens.
 * @returns Their text.
 */
const text = (list: Token[]): string =>
  list.map((token) => (typeof token === "string" ? token : token.t)).join("");

const string = { type: "intrinsic", name: "string" };
const number = { type: "intrinsic", name: "number" };

/**
 * Builds a reference to a symbol.
 *
 * @param name - The symbol name.
 * @param kind - The kind of symbol it resolves to, if it resolves.
 * @param typeArguments - Its type arguments.
 * @returns A reference type.
 */
const reference = (
  name: string,
  kind?: ReflectionKind,
  typeArguments?: object[]
) => ({
  type: "reference",
  name,
  typeArguments,
  reflection: kind === undefined ? undefined : { kind, name },
});

describe("typeTokens", () => {
  it("writes intrinsic types and literals as text", () => {
    expect(tokens(string)).toEqual(["string"]);
    expect(tokens({ type: "literal", toString: () => '"on"' })).toEqual([
      '"on"',
    ]);
  });

  it("links a reference that has an API page, by the folder of its kind", () => {
    expect(
      tokens(reference("UseFooOptions", ReflectionKind.Interface))
    ).toEqual([{ t: "UseFooOptions", h: "/api/interfaces/UseFooOptions" }]);
    expect(tokens(reference("Mode", ReflectionKind.TypeAlias))).toEqual([
      { t: "Mode", h: "/api/type-aliases/Mode" },
    ]);
    expect(tokens(reference("useFoo", ReflectionKind.Function))).toEqual([
      { t: "useFoo", h: "/api/functions/useFoo" },
    ]);
  });

  it("writes a reference without a page as plain text", () => {
    expect(tokens(reference("Promise"))).toEqual(["Promise"]);
    expect(tokens(reference("Prop", ReflectionKind.Property))).toEqual([
      "Prop",
    ]);
  });

  it("writes type arguments after a reference", () => {
    const result = tokens(
      reference("Map", undefined, [
        string,
        reference("Entry", ReflectionKind.Interface),
      ])
    );

    expect(text(result)).toBe("Map<string, Entry>");
    expect(result).toContainEqual({ t: "Entry", h: "/api/interfaces/Entry" });
  });

  it("writes unions, intersections and tuples", () => {
    expect(text(tokens({ type: "union", types: [string, number] }))).toBe(
      "string | number"
    );
    expect(
      text(tokens({ type: "intersection", types: [string, number] }))
    ).toBe("string & number");
    expect(text(tokens({ type: "tuple", elements: [string, number] }))).toBe(
      "[string, number]"
    );
  });

  it("writes optional and rest types", () => {
    expect(text(tokens({ type: "optional", elementType: string }))).toBe(
      "string?"
    );
    expect(text(tokens({ type: "rest", elementType: string }))).toBe(
      "...string"
    );
  });

  it("writes named tuple members and links the type inside them", () => {
    // Built from typedoc's own classes, so the type name the tokenizer matches
    // on is the real one rather than one this spec makes up.
    const tuple = new TupleType([
      new NamedTupleMember(
        "entry",
        true,
        reference("Entry", ReflectionKind.Interface) as never
      ),
      new NamedTupleMember("count", false, new IntrinsicType("number")),
    ]);

    const result = tokens(tuple);

    expect(text(result)).toBe("[entry?: Entry, count: number]");
    expect(result).toContainEqual({ t: "Entry", h: "/api/interfaces/Entry" });
  });

  it("writes type operators", () => {
    expect(
      text(
        tokens({ type: "typeOperator", operator: "readonly", target: string })
      )
    ).toBe("readonly string");
  });

  it("puts parentheses around an array of a union but not of a plain type", () => {
    expect(
      text(
        tokens({
          type: "array",
          elementType: { type: "union", types: [string, number] },
        })
      )
    ).toBe("(string | number)[]");
    expect(text(tokens({ type: "array", elementType: string }))).toBe(
      "string[]"
    );
  });

  describe("function types", () => {
    /**
     * Builds an inline function type.
     *
     * @param signature - The call signature.
     * @param children - Properties of the declaration, which make it an object.
     * @returns A reflection type.
     */
    const fn = (signature: object, children?: object[]) => ({
      type: "reflection",
      toString: () => "{ ... }",
      declaration: { signatures: [signature], children },
    });

    it("writes parameters and the return type", () => {
      const type = fn({
        parameters: [
          { name: "value", flags: {}, type: string },
          { name: "index", flags: { isOptional: true }, type: number },
          { name: "rest", flags: { isRest: true }, type: string },
        ],
        type: reference("Result", ReflectionKind.Interface),
      });

      const result = tokens(type);

      expect(text(result)).toBe(
        "(value: string, index?: number, ...rest: string) => Result"
      );
      expect(result).toContainEqual({
        t: "Result",
        h: "/api/interfaces/Result",
      });
    });

    it("marks a parameter with a default value as optional", () => {
      const type = fn({
        parameters: [
          { name: "size", flags: {}, defaultValue: "10", type: number },
        ],
        type: undefined,
      });

      expect(text(tokens(type))).toBe("(size?: number) => void");
    });

    it("writes the type parameters of a generic function", () => {
      const type = fn({
        typeParameters: [
          { name: "T", type: string, default: string },
          { name: "U" },
        ],
        parameters: [],
        type: number,
      });

      expect(text(tokens(type))).toBe(
        "<T extends string = string, U>() => number"
      );
    });

    it("falls back to typedoc's own text for an object type", () => {
      const type = fn({ parameters: [] }, [{ name: "child" }]);

      expect(tokens(type)).toEqual(["{ ... }"]);
    });
  });

  it("falls back to typedoc's own text for types it does not handle", () => {
    expect(tokens({ type: "query", toString: () => "typeof x" })).toEqual([
      "typeof x",
    ]);
  });
});
