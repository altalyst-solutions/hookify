import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import type { LoadContext } from "@docusaurus/types";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { changelogPlugin } from "../../plugins/changelog";
import {
  type ChangelogPackage,
  escapeMdx,
  parseChangelog,
  parseChangeset,
  renderChangelogIndex,
  renderChangelogPage,
  resolveRelativeLinks,
} from "../../plugins/changelog/transform";

const SOURCE = `# Changelog

Intro text with a [broken link](./CONTRIBUTING.md).

## 0.2.0

### Minor Changes

- [#2](https://example.com/pull/2) Adds \`Array<T>\` support.

## 0.1.1 - 2026-09-24

### Changed

- A dated, hand-written entry.

## 0.1.0

\`\`\`md
## 9.9.9
\`\`\`
`;

const PKG: ChangelogPackage = {
  folder: "lib",
  name: "@scope/lib",
  slug: "lib",
  label: "Lib",
  position: 3,
  summary: "A library.",
};

const LINKS = { repository: "https://github.com/org/repo", revision: "abc123" };

describe("parseChangelog", () => {
  it("returns the releases newest first and drops the title and intro", () => {
    const versions = parseChangelog(SOURCE);

    expect(versions.map((v) => v.version)).toEqual(["0.2.0", "0.1.1", "0.1.0"]);
    expect(versions[0].body).toContain("### Minor Changes");
    expect(JSON.stringify(versions)).not.toContain("Intro text");
  });

  it("keeps what follows the version in the heading", () => {
    const [, dated, plain] = parseChangelog(SOURCE);

    expect(dated.suffix).toBe("- 2026-09-24");
    expect(plain.suffix).toBe("");
  });

  it("does not read a heading inside a code block as a release", () => {
    const versions = parseChangelog(SOURCE);

    expect(versions).toHaveLength(3);
    expect(versions[2].body).toContain("## 9.9.9");
  });

  it("accepts Windows line endings", () => {
    expect(parseChangelog("## 1.0.0\r\n\r\n- A\r\n")).toEqual([
      { version: "1.0.0", suffix: "", body: "- A" },
    ]);
  });

  it("returns nothing for an empty file or one without releases", () => {
    expect(parseChangelog("")).toEqual([]);
    expect(parseChangelog("# Title\n\nNothing yet.\n")).toEqual([]);
  });
});

describe("parseChangeset", () => {
  const changeset = (frontMatter: string, body = "Adds a thing.") =>
    `---\n${frontMatter}\n---\n\n${body}\n`;

  it("reads the bump and the text for the package", () => {
    expect(
      parseChangeset(
        changeset('"@scope/lib": minor\n"@scope/other": patch'),
        "@scope/other"
      )
    ).toEqual({ bump: "patch", body: "Adds a thing." });
  });

  it("keeps a multi-line body as written", () => {
    expect(
      parseChangeset(
        changeset('"@scope/lib": major', "Line one.\n\n- Two"),
        "@scope/lib"
      )?.body
    ).toBe("Line one.\n\n- Two");
  });

  it("returns nothing when the package is not bumped", () => {
    expect(
      parseChangeset(changeset('"@scope/other": minor'), "@scope/lib")
    ).toBeUndefined();
  });

  it("returns nothing for an empty changeset, one without text or without front matter", () => {
    expect(parseChangeset("---\n---\n", "@scope/lib")).toBeUndefined();
    expect(
      parseChangeset(changeset('"@scope/lib": minor', ""), "@scope/lib")
    ).toBeUndefined();
    expect(parseChangeset("No front matter.", "@scope/lib")).toBeUndefined();
  });

  it("accepts Windows line endings", () => {
    expect(
      parseChangeset(
        '---\r\n"@scope/lib": patch\r\n---\r\n\r\nFix.\r\n',
        "@scope/lib"
      )
    ).toEqual({ bump: "patch", body: "Fix." });
  });
});

describe("escapeMdx", () => {
  it("escapes <, { and } in prose", () => {
    expect(escapeMdx("Takes Array<T> or { a: 1 }")).toBe(
      "Takes Array&lt;T> or &#123; a: 1 &#125;"
    );
  });

  it("leaves inline code and fenced code as written", () => {
    const text =
      "Use `Array<T>` or ``{ a }``.\n\n```ts\nconst a = <T>{};\n```\n";

    expect(escapeMdx(text)).toBe(text);
  });

  it("escapes prose that follows a closed fence", () => {
    expect(escapeMdx("```\n<a>\n```\n<b>")).toBe("```\n<a>\n```\n&lt;b>");
  });

  it("keeps a tilde fence open until a matching tilde fence", () => {
    expect(escapeMdx("~~~\n```\n<a>\n~~~\n<b>")).toBe(
      "~~~\n```\n<a>\n~~~\n&lt;b>"
    );
  });
});

describe("resolveRelativeLinks", () => {
  const base = "https://github.com/org/repo/blob/abc/packages/lib/";

  it("makes relative links absolute", () => {
    expect(resolveRelativeLinks("[a](./A.md#x) and [b](../B.md)", base)).toBe(
      "[a](https://github.com/org/repo/blob/abc/packages/lib/A.md#x) and [b](https://github.com/org/repo/blob/abc/packages/B.md)"
    );
  });

  it("leaves absolute links, root paths and anchors alone", () => {
    const text = "[a](https://x.dev/a) [b](/b) [c](#c) [d](mailto:a@b.c)";

    expect(resolveRelativeLinks(text, base)).toBe(text);
  });

  it("leaves links in code alone", () => {
    const text = "`[a](./A.md)`";

    expect(resolveRelativeLinks(text, base)).toBe(text);
  });
});

describe("renderChangelogPage", () => {
  const page = renderChangelogPage(PKG, parseChangelog(SOURCE), LINKS);

  it("writes the front matter the sidebar and table of contents need", () => {
    expect(page.startsWith("---\n")).toBe(true);
    expect(page).toContain('title: "@scope/lib"');
    expect(page).toContain('slug: "/changelog/lib"');
    expect(page).toContain('sidebar_label: "Lib"');
    expect(page).toContain("sidebar_position: 3");
    expect(page).toContain("toc_max_heading_level: 2");
  });

  it("introduces the package and links to the file at the revision", () => {
    expect(page).toContain("A library.");
    expect(page).toContain(
      "(https://github.com/org/repo/blob/abc123/packages/lib/CHANGELOG.md)"
    );
    expect(page).toContain("(https://www.npmjs.com/package/@scope/lib)");
  });

  it("gives each release the id v<version> , keeping a date in the title", () => {
    expect(page).toContain("## 0.2.0 {/* #v0.2.0 */}");
    expect(page).toContain("## 0.1.1 - 2026-09-24 {/* #v0.1.1 */}");
    expect(page).toContain("## 0.1.0 {/* #v0.1.0 */}");
  });

  it("escapes release text but not code", () => {
    const text = renderChangelogPage(
      PKG,
      [{ version: "1.0.0", suffix: "", body: "Adds Foo<T> and `Bar<T>`." }],
      LINKS
    );

    expect(text).toContain("Adds Foo&lt;T> and `Bar<T>`.");
  });

  it("does not include the file's own intro", () => {
    expect(page).not.toContain("Intro text");
    expect(page).not.toContain("CONTRIBUTING");
  });

  describe("with pending changes", () => {
    const pending = renderChangelogPage(PKG, parseChangelog(SOURCE), LINKS, [
      { bump: "patch", body: "Fixes `a<b>`." },
      {
        bump: "major",
        body: "Removes Foo<T>.\n\nSee [the guide](./GUIDE.md).",
      },
      { bump: "patch", body: "Another fix." },
    ]);

    it("lists them first, as Unreleased with the id unreleased", () => {
      expect(pending).toContain("## Unreleased {/* #unreleased */}");
      expect(pending.indexOf("## Unreleased")).toBeLessThan(
        pending.indexOf("## 0.2.0")
      );
    });

    it("groups them by bump type, most significant first", () => {
      expect(pending.indexOf("### Major Changes")).toBeLessThan(
        pending.indexOf("### Patch Changes")
      );
      expect(pending).not.toContain("### Minor Changes\n\n- Fix");
      expect(pending).toContain("- Fixes `a<b>`.\n- Another fix.");
    });

    it("indents the rest of a change under its bullet and escapes it", () => {
      expect(pending).toContain(
        "- Removes Foo&lt;T>.\n\n  See [the guide](https://github.com/org/repo/blob/abc123/packages/lib/GUIDE.md)."
      );
    });
  });

  it("has no Unreleased section without pending changes", () => {
    expect(page).not.toContain("Unreleased");
  });

  it("renders a page with no releases", () => {
    expect(renderChangelogPage(PKG, [], LINKS)).not.toContain("## ");
  });
});

describe("renderChangelogIndex", () => {
  const other: ChangelogPackage = {
    ...PKG,
    name: "@scope/other",
    slug: "other",
    position: 1,
    summary: "Another one.",
  };
  const page = renderChangelogIndex([PKG, other]);

  it("is the first page of the changelog sidebar at /changelog", () => {
    expect(page).toContain('slug: "/changelog"');
    expect(page).toContain("sidebar_position: 0");
  });

  it("lists each package with a link to its page, in sidebar order", () => {
    const first = page.indexOf("[`@scope/other`](./other.md): Another one.");
    const second = page.indexOf("[`@scope/lib`](./lib.md): A library.");

    expect(first).toBeGreaterThan(-1);
    expect(second).toBeGreaterThan(first);
  });
});

describe("changelogPlugin", () => {
  let root: string;
  let siteDir: string;

  const context = () =>
    ({
      siteDir,
      siteConfig: { organizationName: "org", projectName: "repo" },
    }) as LoadContext;

  const writeChangelog = (folder: string, text: string) => {
    fs.mkdirSync(path.join(root, "packages", folder), { recursive: true });
    fs.writeFileSync(path.join(root, "packages", folder, "CHANGELOG.md"), text);
  };

  beforeEach(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), "changelog-"));
    siteDir = path.join(root, "docs-site");
    fs.mkdirSync(siteDir);
  });

  afterEach(() => {
    fs.rmSync(root, { recursive: true, force: true });
    vi.restoreAllMocks();
  });

  it("writes a page for each package", () => {
    writeChangelog("lib", "# Lib\n\n## 1.0.0\n\n- First.\n");

    const plugin = changelogPlugin({ packages: [PKG] })(context());

    expect(plugin.name).toBe("hookify-changelog");
    const page = fs.readFileSync(
      path.join(siteDir, "docs/changelog/lib.md"),
      "utf8"
    );
    expect(page).toContain("## 1.0.0 {/* #v1.0.0 */}");
    expect(page).toContain("- First.");
    expect(page).toContain("https://github.com/org/repo/blob/");
  });

  describe("includeUnreleased", () => {
    const writeChangeset = (name: string, text: string) => {
      fs.mkdirSync(path.join(root, ".changeset"), { recursive: true });
      fs.writeFileSync(path.join(root, ".changeset", name), text);
    };
    const read = () =>
      fs.readFileSync(path.join(siteDir, "docs/changelog/lib.md"), "utf8");

    beforeEach(() => {
      writeChangelog("lib", "## 1.0.0\n\n- First.\n");
      writeChangeset("README.md", "# Changesets\n");
      writeChangeset("b.md", '---\n"@scope/lib": patch\n---\n\nSecond.\n');
      writeChangeset(
        "a.md",
        '---\n"@scope/lib": patch\n---\n\nFirst pending.\n'
      );
      writeChangeset("c.md", '---\n"@scope/other": minor\n---\n\nNot ours.\n');
    });

    it("lists the package's pending changesets in file order", () => {
      changelogPlugin({ packages: [PKG], includeUnreleased: true })(context());

      const page = read();
      expect(page).toContain("## Unreleased");
      expect(page.indexOf("First pending.")).toBeLessThan(
        page.indexOf("Second.")
      );
      expect(page).not.toContain("Not ours.");
      expect(page).not.toContain("# Changesets");
    });

    it("lists nothing by default", () => {
      changelogPlugin({ packages: [PKG] })(context());

      expect(read()).not.toContain("Unreleased");
    });

    it("has no section when nothing is pending or there is no folder", () => {
      fs.rmSync(path.join(root, ".changeset"), { recursive: true });
      changelogPlugin({ packages: [PKG], includeUnreleased: true })(context());

      expect(read()).not.toContain("Unreleased");
    });
  });

  it("writes an index that lists only the packages that have a page", () => {
    writeChangelog("lib", "## 1.0.0\n\n- First.\n");
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const missing = {
      ...PKG,
      folder: "missing",
      name: "@scope/missing",
      slug: "missing",
    };

    changelogPlugin({ packages: [PKG, missing] })(context());

    const index = fs.readFileSync(
      path.join(siteDir, "docs/changelog/index.md"),
      "utf8"
    );
    expect(index).toContain("./lib.md");
    expect(index).not.toContain("missing");
  });

  it("removes pages left from an earlier build", () => {
    writeChangelog("lib", "## 1.0.0\n\n- First.\n");
    const stale = path.join(siteDir, "docs/changelog/gone.md");
    fs.mkdirSync(path.dirname(stale), { recursive: true });
    fs.writeFileSync(stale, "old");

    changelogPlugin({ packages: [PKG] })(context());

    expect(fs.existsSync(stale)).toBe(false);
  });

  it("skips a package without a changelog and warns", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    changelogPlugin({ packages: [PKG] })(context());

    expect(fs.readdirSync(path.join(siteDir, "docs/changelog"))).toEqual([]);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("@scope/lib"));
  });
});
