import { describe, expect, it } from "vitest";

import {
  buildDeprecationMap,
  type DeprecationInputs,
  type ExportedName,
  type RemovedExport,
} from "../scripts/deprecation-map.ts";
import { REMOVED_EXPORTS } from "../scripts/removed-exports.ts";

/**
 * Describes a library's exports.
 *
 * @param names - Each export as `[name, isType, @deprecated text]`.
 * @returns The exports, by name.
 */
const library = (
  ...names: [string, boolean, string?][]
): Map<string, ExportedName> =>
  new Map(
    names.map(([name, isType, deprecated]) => [
      name,
      { name, isType, deprecated },
    ])
  );

/** The removal that the real list schedules, as a made-up library sees it. */
const REMOVED: Record<string, RemovedExport> = {
  useOld: { kind: "hook", replacement: "useNew", removedIn: "2.0.0" },
  OldOptions: { kind: "type", replacement: "NewOptions", removedIn: "2.0.0" },
};

/**
 * Builds the map for a made-up library.
 *
 * @param overrides - Inputs to change.
 * @returns The map.
 */
const build = (overrides: Partial<DeprecationInputs> = {}) =>
  buildDeprecationMap({
    exported: library(
      ["useNew", false],
      ["NewOptions", true],
      ["useOld", false, "Use `useNew`."],
      ["OldOptions", true, "Renamed to `NewOptions`."]
    ),
    pages: new Map([["useOld", "useNew"]]),
    removed: REMOVED,
    libraryVersion: "1.5.0",
    ...overrides,
  });

describe("buildDeprecationMap", () => {
  it("adds the removal version to the exports the library still deprecates", () => {
    expect(build()).toEqual({
      OldOptions: {
        kind: "type",
        replacement: "NewOptions",
        removedIn: "2.0.0",
      },
      useOld: { kind: "hook", replacement: "useNew", removedIn: "2.0.0" },
    });
  });

  it("leaves out removedIn for exports with no planned removal", () => {
    expect(build({ removed: {} })).toEqual({
      OldOptions: { kind: "type", replacement: "NewOptions" },
      useOld: { kind: "hook", replacement: "useNew" },
    });
  });

  describe("after the library removed the exports", () => {
    const afterRemoval = {
      exported: library(["useNew", false], ["NewOptions", true]),
      pages: new Map<string, string>(),
      libraryVersion: "2.0.0",
    };

    it("still maps them from the list, marked as removed", () => {
      expect(build(afterRemoval)).toEqual({
        OldOptions: {
          kind: "type",
          replacement: "NewOptions",
          removedIn: "2.0.0",
          removed: true,
        },
        useOld: {
          kind: "hook",
          replacement: "useNew",
          removedIn: "2.0.0",
          removed: true,
        },
      });
    });

    it("needs the replacement to still exist", () => {
      expect(() =>
        build({
          ...afterRemoval,
          exported: library(["NewOptions", true]),
        })
      ).toThrow(
        "useOld is replaced by useNew, which the library doesn't export."
      );
    });

    it("needs the replacement not to be deprecated", () => {
      expect(() =>
        build({
          ...afterRemoval,
          exported: library(
            ["useNew", false, "Use `useNewer`."],
            ["NewOptions", true]
          ),
          pages: new Map([["useNew", "useNewer"]]),
        })
      ).toThrow("useOld is replaced by useNew, which is deprecated too.");
    });
  });

  describe("drift between the list and the library", () => {
    it("fails when an export outlives the version that was to remove it", () => {
      expect(() => build({ libraryVersion: "2.0.0" })).toThrow(
        "useOld was due to be removed in 2.0.0, but the library is at 2.0.0 and still exports it."
      );
      expect(() => build({ libraryVersion: "2.3.1" })).toThrow(
        "OldOptions was due to be removed in 2.0.0"
      );
      expect(() => build({ libraryVersion: "10.0.0" })).toThrow(
        "was due to be removed in 2.0.0"
      );
    });

    it("compares versions as numbers, not text", () => {
      expect(() => build({ libraryVersion: "1.10.0" })).not.toThrow();
      expect(() => build({ libraryVersion: "1.9.9" })).not.toThrow();
    });

    it("fails when the listed export is still exported without @deprecated", () => {
      expect(() =>
        build({
          exported: library(
            ["useNew", false],
            ["NewOptions", true],
            ["useOld", false],
            ["OldOptions", true, "Renamed to `NewOptions`."]
          ),
          pages: new Map(),
        })
      ).toThrow(
        "useOld is in the removed-exports list but the library still exports it without @deprecated."
      );
    });

    it("fails when the library and the list name different replacements", () => {
      expect(() =>
        build({
          removed: {
            ...REMOVED,
            useOld: {
              kind: "hook",
              replacement: "useOther",
              removedIn: "2.0.0",
            },
          },
        })
      ).toThrow(
        "useOld is replaced by useNew in the library but by useOther in the removed-exports list."
      );
    });

    it("fails when the kind doesn't match the name", () => {
      expect(() =>
        build({
          removed: {
            ...REMOVED,
            useOld: { kind: "type", replacement: "useNew", removedIn: "2.0.0" },
          },
        })
      ).toThrow("useOld is listed as a type, which doesn't match its name.");
    });

    it("fails on a removedIn that isn't a version", () => {
      expect(() =>
        build({
          removed: {
            ...REMOVED,
            useOld: { kind: "hook", replacement: "useNew", removedIn: "next" },
          },
        })
      ).toThrow('useOld is removed in "next", which isn\'t a version');
    });
  });

  describe("the library's own deprecations", () => {
    it("still need a docs page for each deprecated hook", () => {
      expect(() => build({ pages: new Map() })).toThrow(
        "useOld has @deprecated in the library but its docs page isn't marked"
      );
    });

    it("still need a replacement named in backticks for each type", () => {
      expect(() =>
        build({
          exported: library(
            ["useNew", false],
            ["NewOptions", true],
            ["useOld", false, "Use `useNew`."],
            ["OldOptions", true, "Renamed."]
          ),
        })
      ).toThrow("OldOptions's @deprecated text must name its replacement");
    });

    it("report every problem at once", () => {
      expect(() =>
        build({
          pages: new Map(),
          libraryVersion: "2.0.0",
        })
      ).toThrow(/useOld has @deprecated[\s\S]*was due to be removed/);
    });
  });
});

describe("the plugin's list of removed exports", () => {
  it("lists plain versions and replacements that are not themselves removed", () => {
    for (const [name, entry] of Object.entries(REMOVED_EXPORTS)) {
      expect(entry.removedIn, name).toMatch(/^\d+\.\d+\.\d+$/);
      expect(entry.replacement, name).not.toBe(name);
      expect(REMOVED_EXPORTS[entry.replacement], name).toBeUndefined();
    }
  });
});
