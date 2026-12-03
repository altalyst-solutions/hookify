/**
 * @file Builds the map from deprecated and removed `@altalyst/hookify` exports
 * to their replacements, from three inputs that it cross-checks, so the
 * `no-deprecated-hooks` rule can't drift from the library:
 *
 * - the library's exports, with their `@deprecated` tags;
 * - the hook pages' `deprecated: true` and `replacedBy` front matter;
 * - the plugin's own list of exports that are scheduled for removal or already
 *   removed (`removed-exports.ts`), which is what keeps the rule able to
 *   migrate code after the library no longer exports a name.
 *
 * It is pure, so tests can run it on made-up libraries, such as one from after
 * a removal. `build-deprecations.ts` reads the real inputs and writes the
 * result.
 */

/** What kind of export a deprecation is about. */
export type Kind = "hook" | "type";

/** One deprecated or removed export. */
export interface Deprecation {
  /** Whether it is a hook or a type. */
  kind: Kind;
  /** The export to use instead. */
  replacement: string;
  /** The library version that removes, or removed, it, such as `0.16.0`. */
  removedIn?: string;
  /** `true` when the library no longer exports it. */
  removed?: boolean;
}

/** An export of the library's type definitions. */
export interface ExportedName {
  /** The exported name. */
  name: string;
  /** Whether it is declared as a type or interface, rather than a value. */
  isType: boolean;
  /** The text of its `@deprecated` tag, if it has one. */
  deprecated?: string;
}

/** What the plugin's list says about an export that is going or gone. */
export interface RemovedExport {
  /** Whether it is a hook or a type. */
  kind: Kind;
  /** The export to use instead. */
  replacement: string;
  /** The library version that removes it, such as `0.16.0`. */
  removedIn: string;
}

/** The inputs of {@link buildDeprecationMap}. */
export interface DeprecationInputs {
  /** The library's exports, by name. */
  exported: Map<string, ExportedName>;
  /** The deprecated hook pages' `replacedBy`, by hook name. */
  pages: Map<string, string>;
  /** The plugin's list of exports that are scheduled for removal or removed. */
  removed: Readonly<Record<string, RemovedExport>>;
  /** The library's current version. */
  libraryVersion: string;
}

/** Matches a hook's name. */
const HOOK_NAME = /^use[A-Z]/;

/** Matches a plain `major.minor.patch` version. */
const VERSION = /^\d+\.\d+\.\d+$/;

/**
 * Checks whether a version is at least another.
 *
 * @param version - A `major.minor.patch` version.
 * @param minimum - Another one.
 * @returns `true` when `version` is `minimum` or later.
 */
const isAtLeast = (version: string, minimum: string): boolean => {
  const a = version.split(".").map(Number);
  const b = minimum.split(".").map(Number);
  for (let index = 0; index < 3; index++) {
    if (a[index] !== b[index]) return a[index] > b[index];
  }
  return true;
};

/**
 * Builds the map, or throws a message that says what to fix.
 *
 * @param inputs - See {@link DeprecationInputs}.
 * @returns Each deprecated or removed export and what replaces it, by name.
 */
export const buildDeprecationMap = ({
  exported,
  pages,
  removed,
  libraryVersion,
}: DeprecationInputs): Record<string, Deprecation> => {
  const problems: string[] = [];
  const result: Record<string, Deprecation> = {};

  /**
   * Checks that a replacement is exported and current.
   *
   * @param name - The deprecated or removed export.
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

  for (const [name, entry] of Object.entries(removed)) {
    if (!VERSION.test(entry.removedIn)) {
      problems.push(
        `${name} is removed in "${entry.removedIn}", which isn't a version such as 0.16.0.`
      );
      continue;
    }
    if (HOOK_NAME.test(name) !== (entry.kind === "hook")) {
      problems.push(
        `${name} is listed as a ${entry.kind}, which doesn't match its name.`
      );
      continue;
    }

    const current = exported.get(name);
    if (current === undefined) {
      // Gone from the library: the list is now the only record of it.
      if (checkReplacement(name, entry.replacement)) {
        result[name] = { ...entry, removed: true };
      }
      continue;
    }

    if (current.deprecated === undefined) {
      problems.push(
        `${name} is in the removed-exports list but the library still exports it without @deprecated.`
      );
    } else if (isAtLeast(libraryVersion, entry.removedIn)) {
      problems.push(
        `${name} was due to be removed in ${entry.removedIn}, but the library is at ${libraryVersion} and still exports it. Remove it, or change removedIn in removed-exports.ts.`
      );
    } else if (result[name] === undefined) {
      // Its own problem was reported above.
    } else if (
      result[name].kind !== entry.kind ||
      result[name].replacement !== entry.replacement
    ) {
      problems.push(
        `${name} is replaced by ${result[name].replacement} in the library but by ${entry.replacement} in the removed-exports list.`
      );
    } else {
      result[name] = { ...result[name], removedIn: entry.removedIn };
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
