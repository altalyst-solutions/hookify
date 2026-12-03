/**
 * @file Generates `src/generated/deprecations.json`, the map from each
 * deprecated `@altalyst/hookify` export to its replacement, which the
 * `no-deprecated-hooks` rule reads.
 *
 * It combines two sources, so the map never drifts from the library:
 *
 * - the docs pages (`docs-site/docs/hooks/use-x.mdx`), whose front matter marks
 *   a hook `deprecated: true` and names its `replacedBy`;
 * - the library's bundled type definitions (`packages/hookify/dist/index.d.ts`),
 *   where every deprecated export carries a `@deprecated` tag. Hooks are
 *   checked against the pages; types take their replacement from the first
 *   inline code in the tag, such as "Renamed to `UseThrottledValueOptions`".
 *
 * It also writes `src/generated/meta.json` with this package's own name and
 * version, so the plugin can report them without reading `package.json` at
 * run time, which a bundle for both ESM and CommonJS can't do portably.
 *
 * Run it with `pnpm build:data` after building the library. It fails when the
 * two sources disagree, when a replacement is missing, isn't exported or is
 * itself deprecated, or when a deprecated export is neither a hook nor a type.
 */

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

import ts from "typescript";
import { parse } from "yaml";

/** Absolute path of the repository root. */
const ROOT = resolve(import.meta.dirname, "../../..");

/** The library's bundled type definitions. */
const DECLARATIONS = resolve(ROOT, "packages/hookify/dist/index.d.ts");

/** The library's manifest, for the version the map describes. */
const LIBRARY_MANIFEST = resolve(ROOT, "packages/hookify/package.json");

/** Directory holding one `.mdx` page per hook. */
const PAGES_DIR = resolve(ROOT, "docs-site/docs/hooks");

/** Where the generated map is written; the build bundles it into `dist`. */
const OUTPUT = resolve(
  import.meta.dirname,
  "../src/generated/deprecations.json"
);

/** This package's manifest, whose name and version the plugin reports. */
const PACKAGE_MANIFEST = resolve(import.meta.dirname, "../package.json");

/** Where this package's name and version are written for the plugin's `meta`. */
const META_OUTPUT = resolve(import.meta.dirname, "../src/generated/meta.json");

/** What kind of export a deprecation is about. */
type Kind = "hook" | "type";

/** One deprecated export. */
interface Deprecation {
  /** Whether it is a hook or a type. */
  kind: Kind;
  /** The export to use instead. */
  replacement: string;
}

/** An export of the library's type definitions. */
interface ExportedName {
  /** The exported name. */
  name: string;
  /** Whether it is declared as a type or interface, rather than a value. */
  isType: boolean;
  /** The text of its `@deprecated` tag, if it has one. */
  deprecated?: string;
}

/**
 * Lists the library's exports and which of them are deprecated.
 *
 * @returns Every exported declaration of `index.d.ts`, by name.
 */
const readExports = (): Map<string, ExportedName> => {
  const source = ts.createSourceFile(
    DECLARATIONS,
    readFileSync(DECLARATIONS, "utf8"),
    ts.ScriptTarget.ES2022,
    true
  );
  const exported = new Map<string, ExportedName>();

  /**
   * Records one exported declaration.
   *
   * @param name - Its name.
   * @param isType - Whether it is a type or an interface.
   * @param carrier - The node that holds its JSDoc.
   */
  const add = (name: string, isType: boolean, carrier: ts.Node) => {
    const tag = ts
      .getJSDocTags(carrier)
      .find((entry) => entry.tagName.text === "deprecated");
    exported.set(name, {
      name,
      isType,
      deprecated:
        tag === undefined
          ? undefined
          : (ts.getTextOfJSDocComment(tag.comment) ?? "")
              .replace(/\s*\n\s*/g, " ")
              .trim(),
    });
  };

  for (const statement of source.statements) {
    const isExported = ts
      .getModifiers(statement as ts.HasModifiers)
      ?.some((modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword);
    if (!isExported) continue;

    if (ts.isVariableStatement(statement)) {
      for (const declaration of statement.declarationList.declarations) {
        if (ts.isIdentifier(declaration.name)) {
          add(declaration.name.text, false, statement);
        }
      }
    } else if (ts.isTypeAliasDeclaration(statement)) {
      add(statement.name.text, true, statement);
    } else if (ts.isInterfaceDeclaration(statement)) {
      add(statement.name.text, true, statement);
    } else if (
      (ts.isFunctionDeclaration(statement) ||
        ts.isClassDeclaration(statement)) &&
      statement.name
    ) {
      add(statement.name.text, false, statement);
    }
  }
  return exported;
};

/**
 * Reads the hooks that the docs mark as deprecated.
 *
 * @returns Each deprecated hook's name and the hook its page says replaces it.
 */
const readDeprecatedPages = (): Map<string, string> => {
  const pages = new Map<string, string>();
  for (const file of readdirSync(PAGES_DIR).filter((name) =>
    name.endsWith(".mdx")
  )) {
    const match = /^---\n([\s\S]*?)\n---\n/.exec(
      readFileSync(resolve(PAGES_DIR, file), "utf8")
    );
    if (!match) continue;
    const data = (parse(match[1]) ?? {}) as Record<string, unknown>;
    if (data.deprecated !== true) continue;
    if (typeof data.title !== "string" || typeof data.replacedBy !== "string") {
      throw new Error(
        `${file} is marked deprecated but has no \`title\` or \`replacedBy\`.`
      );
    }
    pages.set(data.title, data.replacedBy);
  }
  return pages;
};

/** Matches a hook's name. */
const HOOK_NAME = /^use[A-Z]/;

/** Builds the map, or throws a message that says what to fix. */
const build = (): Record<string, Deprecation> => {
  const exported = readExports();
  const pages = readDeprecatedPages();
  const problems: string[] = [];
  const result: Record<string, Deprecation> = {};

  /**
   * Checks that a replacement is exported and current.
   *
   * @param name - The deprecated export.
   * @param replacement - What it says to use instead.
   * @returns `true` when the replacement is usable.
   */
  const checkReplacement = (name: string, replacement: string) => {
    const target = exported.get(replacement);
    if (!target) {
      problems.push(
        `${name} is replaced by ${replacement}, which the library doesn't export.`
      );
    } else if (target.deprecated !== undefined) {
      problems.push(
        `${name} is replaced by ${replacement}, which is deprecated too.`
      );
    } else {
      return true;
    }
    return false;
  };

  const deprecatedHooks = [...exported.values()].filter(
    (entry) => entry.deprecated !== undefined && HOOK_NAME.test(entry.name)
  );
  for (const { name } of deprecatedHooks) {
    if (!pages.has(name)) {
      problems.push(
        `${name} has @deprecated in the library but its docs page isn't marked \`deprecated: true\` with \`replacedBy\`.`
      );
    }
  }
  for (const [name, replacement] of pages) {
    const entry = exported.get(name);
    if (entry?.deprecated === undefined) {
      problems.push(
        `${name}'s docs page is marked deprecated but the library's @deprecated tag is missing.`
      );
    } else if (checkReplacement(name, replacement)) {
      result[name] = { kind: "hook", replacement };
    }
  }

  for (const entry of exported.values()) {
    if (entry.deprecated === undefined || HOOK_NAME.test(entry.name)) continue;
    if (!entry.isType) {
      problems.push(
        `${entry.name} is deprecated but is neither a hook nor a type, which the rule doesn't handle yet.`
      );
      continue;
    }
    const replacement = /`([A-Za-z_$][\w$]*)`/.exec(entry.deprecated)?.[1];
    if (replacement === undefined) {
      problems.push(
        `${entry.name}'s @deprecated text must name its replacement in backticks, such as "Renamed to \`NewName\`".`
      );
    } else if (checkReplacement(entry.name, replacement)) {
      result[entry.name] = { kind: "type", replacement };
    }
  }

  if (problems.length > 0) {
    throw new Error(
      `Can't build the deprecation map:\n${problems.map((problem) => `  - ${problem}`).join("\n")}`
    );
  }
  return Object.fromEntries(
    Object.entries(result).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
  );
};

/** Builds the map and writes it. */
const main = () => {
  try {
    readFileSync(DECLARATIONS);
  } catch {
    throw new Error(
      `${DECLARATIONS} doesn't exist. Build the library first with \`pnpm -F @altalyst/hookify build\`.`
    );
  }
  const { version } = JSON.parse(readFileSync(LIBRARY_MANIFEST, "utf8")) as {
    version: string;
  };
  const deprecated = build();
  const { name, version: pluginVersion } = JSON.parse(
    readFileSync(PACKAGE_MANIFEST, "utf8")
  ) as { name: string; version: string };

  mkdirSync(dirname(OUTPUT), { recursive: true });
  writeFileSync(
    OUTPUT,
    `${JSON.stringify({ hookifyVersion: version, deprecated }, null, 2)}\n`
  );
  writeFileSync(
    META_OUTPUT,
    `${JSON.stringify({ name, version: pluginVersion }, null, 2)}\n`
  );
  console.log(
    `Wrote ${Object.keys(deprecated).length} deprecated exports for @altalyst/hookify ${version} to src/generated/deprecations.json`
  );
};

main();
