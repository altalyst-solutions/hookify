/**
 * @file Generates `src/generated/deprecations.json`, the map from each
 * deprecated `@altalyst/hookify` export to its replacement, which the
 * `no-deprecated-hooks` rule reads.
 *
 * It reads the library's inputs, and `deprecation-map.ts` cross-checks them
 * so the map never drifts from the library:
 *
 * - the docs pages (`docs-site/docs/hooks/use-x.mdx`), whose front matter marks
 *   a hook `deprecated: true` and names its `replacedBy`;
 * - the library's bundled type definitions (`packages/hookify/dist/index.d.ts`),
 *   where every deprecated export carries a `@deprecated` tag. Hooks are
 *   checked against the pages; types take their replacement from the first
 *   inline code in the tag, such as "Renamed to `UseThrottledValueOptions`";
 * - `removed-exports.ts`, the plugin's list of exports scheduled for removal or
 *   already removed, which keeps the rule working after the library drops a
 *   name.
 *
 * It also writes `src/generated/meta.json` with this package's own name and
 * version, so the plugin can report them without reading `package.json` at
 * run time, which a bundle for both ESM and CommonJS can't do portably.
 *
 * Run it with `pnpm build:data` after building the library. It fails when the
 * sources disagree, when a replacement is missing, isn't exported or is itself
 * deprecated, when a deprecated export is neither a hook nor a type, or when an
 * export outlives the version that was meant to remove it.
 */

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

import ts from "typescript";
import { parse } from "yaml";

import { buildDeprecationMap, type ExportedName } from "./deprecation-map.ts";
import { REMOVED_EXPORTS } from "./removed-exports.ts";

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
  const deprecated = buildDeprecationMap({
    exported: readExports(),
    pages: readDeprecatedPages(),
    removed: REMOVED_EXPORTS,
    libraryVersion: version,
  });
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
