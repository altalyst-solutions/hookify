import { describe, expect, it } from "vitest";

import { CATEGORIES } from "../../src/lib/categories.mjs";
import { releaseNotesPath, versionAnchor } from "../../src/lib/changelog";
import { formatSize } from "../../src/lib/format-size";
import {
  guideIdFromSource,
  hookNameCandidates,
  toHookDocId,
} from "../../src/lib/hook-names";
import { sortHooks } from "../../src/lib/sort-hooks";

describe("CATEGORIES", () => {
  it("lists each category once, with a label and a description", () => {
    const ids = CATEGORIES.map((category) => category.id);

    expect(new Set(ids).size).toBe(ids.length);
    for (const { id, label, description } of CATEGORIES) {
      expect(id).toMatch(/^[a-z]+$/);
      expect(label).not.toBe("");
      expect(description).not.toBe("");
    }
  });
});

describe("formatSize", () => {
  it("writes bytes below 1000 and kilobytes from there", () => {
    expect(formatSize(126)).toBe("126 B");
    expect(formatSize(999)).toBe("999 B");
    expect(formatSize(1000)).toBe("1 kB");
    expect(formatSize(1040)).toBe("1.04 kB");
    expect(formatSize(8696)).toBe("8.7 kB");
  });
});

describe("toHookDocId", () => {
  it("turns a hook name into the id of its page", () => {
    expect(toHookDocId("useDebouncedValue")).toBe("hooks/use-debounced-value");
    expect(toHookDocId("useApi")).toBe("hooks/use-api");
  });
});

describe("guideIdFromSource", () => {
  it("finds the hook file a symbol is defined in", () => {
    expect(
      guideIdFromSource(
        "https://github.com/o/r/blob/abc/packages/hookify/src/hooks/use-api.ts#L31"
      )
    ).toBe("hooks/use-api");
    expect(guideIdFromSource("https://x/hooks/use-a-b.ts")).toBe(
      "hooks/use-a-b"
    );
  });

  it("finds nothing for files outside the hooks folder", () => {
    expect(
      guideIdFromSource("https://x/packages/hookify/src/utils/dev.ts#L1")
    ).toBeUndefined();
    expect(guideIdFromSource("")).toBeUndefined();
  });
});

describe("hookNameCandidates", () => {
  it("strips a suffix and lowercases the first letter, most specific first", () => {
    expect(hookNameCandidates("UseCooldownOptions")).toEqual([
      "useCooldown",
      "useCooldownOptions",
    ]);
    expect(hookNameCandidates("UseFooReturn")).toEqual([
      "useFoo",
      "useFooReturn",
    ]);
  });

  it("names the hook itself for a symbol without a suffix", () => {
    expect(hookNameCandidates("UseEventListener")).toEqual([
      "useEventListener",
    ]);
    expect(hookNameCandidates("useNow")).toEqual(["useNow"]);
  });

  it("offers nothing for a symbol that is not a hook name", () => {
    expect(hookNameCandidates("ApiError")).toEqual([]);
  });
});

describe("sortHooks", () => {
  const items = [
    { label: "useB", size: 300 },
    { label: "useA", size: 300 },
    { label: "useC", size: 100 },
  ];
  const sizeOf = (item: (typeof items)[number]): number => item.size;
  const labelOf = (item: (typeof items)[number]): string => item.label;

  it("keeps the given order by default", () => {
    expect(sortHooks(items, "default", sizeOf, labelOf)).toBe(items);
  });

  it("sorts by name", () => {
    expect(
      sortHooks(items, "name", sizeOf, labelOf).map((item) => item.label)
    ).toEqual(["useA", "useB", "useC"]);
  });

  it("sorts by size, with the name breaking ties", () => {
    expect(
      sortHooks(items, "size", sizeOf, labelOf).map((item) => item.label)
    ).toEqual(["useC", "useA", "useB"]);
  });

  it("does not change the given array", () => {
    const copy = [...items];

    sortHooks(items, "size", sizeOf, labelOf);

    expect(items).toEqual(copy);
  });
});

describe("versionAnchor", () => {
  it("matches the release tag", () => {
    expect(versionAnchor("0.15.2")).toBe("v0.15.2");
  });
});

describe("releaseNotesPath", () => {
  it("links to the latest release on the stable docs", () => {
    expect(releaseNotesPath(false, "0.15.2")).toBe(
      "/changelog/hookify#v0.15.2"
    );
  });

  it("links to the top of the page when the version is unknown", () => {
    expect(releaseNotesPath(false)).toBe("/changelog/hookify");
  });

  it("links to the top of the page on the next docs", () => {
    expect(releaseNotesPath(true, "0.15.2")).toBe("/changelog/hookify");
  });
});
