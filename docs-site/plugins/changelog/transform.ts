import { versionAnchor } from "../../src/lib/changelog";

/** One release in a changelog. */
export interface ChangelogVersion {
  /** The version number, such as `0.15.2`. */
  version: string;
  /**
   * The rest of the heading after the version, such as `- 2026-09-24` for the
   * releases that predate Changesets. Empty for the others.
   */
  suffix: string;
  /** The Markdown under the heading, without the heading itself. */
  body: string;
}

/** Describes one package whose changelog is shown on the site. */
export interface ChangelogPackage {
  /** The folder of the package, relative to `packages/`, such as `hookify`. */
  folder: string;
  /** The npm name, such as `@altalyst/hookify`. */
  name: string;
  /** The page name under `/changelog/`, such as `hookify`. */
  slug: string;
  /** The label of the page in the sidebar. */
  label: string;
  /** Where the page sits in the sidebar, lowest first. */
  position: number;
  /** One sentence on what the package is, shown above the versions. */
  summary: string;
}

/** Where the changelog's files are published, used for the links on a page. */
export interface ChangelogLinks {
  /** The repository on GitHub, without a trailing slash. */
  repository: string;
  /** The git revision the docs are built from. */
  revision: string;
}

/** The bump types of a changeset, most significant first. */
export const BUMP_TYPES = ["major", "minor", "patch"] as const;

/** How much a changeset bumps a package. */
export type BumpType = (typeof BUMP_TYPES)[number];

/** A change that is merged but not released yet, from one changeset. */
export interface PendingChange {
  /** How much the changeset bumps the package. */
  bump: BumpType;
  /** What the changeset says, as Markdown. */
  body: string;
}

/**
 * A line of a changeset's front matter, such as
 * `"@altalyst/hookify": minor`. Group 1 is the package and group 2 the bump.
 */
const BUMP_LINE = /^\s*"?([^":\s]+)"?\s*:\s*(major|minor|patch)\s*$/;

/**
 * A version heading as Changesets writes it (`## 0.15.2`) or as it was written
 * by hand before (`## 0.5.1 - 2026-09-24`). Group 1 is the version and group 2
 * what follows it.
 */
const VERSION_HEADING = /^## (\d+\.\d+\.\d+)(.*)$/;

/** The start of a fenced code block. Group 1 is the fence. */
const FENCE = /^\s*(`{3,}|~{3,})/;

/**
 * Finds out whether a line opens or closes a fenced code block.
 *
 * @param line - The line to check.
 * @param open - The fence that is currently open, if any.
 * @returns The fence that is open after this line.
 */
const trackFence = (line: string, open: string | undefined) => {
  const fence = FENCE.exec(line)?.[1];
  if (fence === undefined) {
    return open;
  }
  if (open === undefined) {
    return fence;
  }
  return fence[0] === open[0] && fence.length >= open.length ? undefined : open;
};

/**
 * Splits a changelog into its releases. The title and any text before the
 * first release heading are dropped, since the page shows its own
 * introduction. A heading inside a fenced code block is not a release.
 *
 * @param source - The contents of a `CHANGELOG.md`.
 * @returns The releases in the order they appear, newest first.
 */
export const parseChangelog = (source: string): ChangelogVersion[] => {
  const versions: { version: string; suffix: string; lines: string[] }[] = [];
  let fence: string | undefined;

  for (const line of source.split(/\r?\n/)) {
    // The comment is how Docusaurus reads a custom heading id, since the
    // `{#id}` form is off under its `future.v4` flag.
    const heading = fence === undefined ? VERSION_HEADING.exec(line) : null;
    fence = trackFence(line, fence);

    if (heading) {
      versions.push({
        version: heading[1],
        suffix: heading[2].trim(),
        lines: [],
      });
    } else if (versions.length > 0) {
      versions[versions.length - 1].lines.push(line);
    }
  }

  return versions.map(({ version, suffix, lines }) => ({
    version,
    suffix,
    body: lines.join("\n").trim(),
  }));
};

/**
 * Reads one pending changeset, a file in `.changeset` such as:
 *
 * ```md
 * ---
 * "@altalyst/hookify": minor
 * ---
 *
 * Adds a hook.
 * ```
 *
 * The front matter is read line by line, since it only ever lists packages and
 * bumps, which keeps the docs site free of a YAML dependency.
 *
 * @param source - The contents of the changeset file.
 * @param packageName - The package to read the change for.
 * @returns The change, or `undefined` when the file has no front matter, does
 *   not bump the package, or has no text.
 */
export const parseChangeset = (
  source: string,
  packageName: string
): PendingChange | undefined => {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(source);
  if (!match) {
    return undefined;
  }
  const bump = match[1]
    .split(/\r?\n/)
    .map((line) => BUMP_LINE.exec(line))
    .find((found) => found?.[1] === packageName)?.[2] as BumpType | undefined;
  const body = match[2].trim();
  return bump && body ? { bump, body } : undefined;
};

/**
 * Applies a change to the prose of a Markdown text only: not to fenced code
 * blocks and not to inline code, which must stay as written.
 *
 * @param text - The Markdown to change.
 * @param change - Rewrites one piece of prose.
 * @returns The text with the change applied to its prose.
 */
const mapProse = (text: string, change: (prose: string) => string) => {
  let fence: string | undefined;

  return text
    .split("\n")
    .map((line) => {
      const wasInCode = fence !== undefined;
      fence = trackFence(line, fence);
      if (wasInCode || fence !== undefined) {
        return line;
      }
      // Odd parts of the split are inline code spans, with their backticks.
      return line
        .split(/(`+[^`]*?`+)/)
        .map((part, index) => (index % 2 === 1 ? part : change(part)))
        .join("");
    })
    .join("\n");
};

/**
 * Escapes the characters that MDX reads as JSX or an expression (`<`, `{` and
 * `}`) in the prose of a Markdown text, so that a changeset such as "Accepts
 * `Array<T>` or a `{ ... }` object" can never fail the build, even if its
 * author forgot the backticks.
 *
 * @param text - The Markdown to escape.
 * @returns The text with those characters written as HTML entities.
 */
export const escapeMdx = (text: string) =>
  mapProse(text, (prose) =>
    prose
      .replace(/</g, "&lt;")
      .replace(/\{/g, "&#123;")
      .replace(/\}/g, "&#125;")
  );

/**
 * Points the relative links of a Markdown text at the package's folder on
 * GitHub, since a link such as `./README.md` has no page on the docs site.
 * Absolute URLs, root paths and in-page anchors are left alone.
 *
 * @param text - The Markdown to change.
 * @param base - The URL of the package's folder, ending in a slash.
 * @returns The text with every relative link made absolute.
 */
export const resolveRelativeLinks = (text: string, base: string) =>
  mapProse(text, (prose) =>
    prose.replace(
      /\]\((?!#|\/|[a-z][a-z0-9+.-]*:)([^)\s]+)\)/gi,
      (_match, target: string) => `](${new URL(target, base).href})`
    )
  );

/** The heading of each bump type, as Changesets writes them in a changelog. */
const BUMP_HEADINGS: Record<BumpType, string> = {
  major: "Major Changes",
  minor: "Minor Changes",
  patch: "Patch Changes",
};

/**
 * Builds the "Unreleased" section of a changelog page from the pending
 * changesets of a package, grouped by bump type like a release is. Its heading
 * id is `unreleased`.
 *
 * @param changes - The pending changes of the package.
 * @param folderUrl - The URL of the package's folder, for relative links.
 * @returns The Markdown of the section.
 */
const renderUnreleased = (changes: PendingChange[], folderUrl: string) => {
  const groups = BUMP_TYPES.flatMap((bump) => {
    const bodies = changes
      .filter((change) => change.bump === bump)
      .map(({ body }) =>
        // A bullet per change, with its other lines indented under it.
        `- ${escapeMdx(resolveRelativeLinks(body, folderUrl))}`
          .split("\n")
          .map((line, index) => (index === 0 || !line ? line : `  ${line}`))
          .join("\n")
      );
    return bodies.length > 0
      ? [`### ${BUMP_HEADINGS[bump]}\n\n${bodies.join("\n")}`]
      : [];
  });

  return [
    "## Unreleased {/* #unreleased */}",
    "These changes are merged but not released yet, and they may be reworded when the release is made.",
    ...groups,
  ].join("\n\n");
};

/**
 * Builds the Markdown of one package's changelog page: its front matter, a
 * short introduction, the unreleased changes if there are any, and a section
 * per release. Each release heading gets the
 * id from {@link versionAnchor}, so a link such as
 * `/changelog/hookify#v0.15.2` lands on it.
 *
 * @param pkg - The package the page is about.
 * @param versions - The package's releases, from {@link parseChangelog}.
 * @param links - Where the package's files are published.
 * @param pending - The package's pending changes, which are listed first.
 * @returns The content of the page.
 */
export const renderChangelogPage = (
  pkg: ChangelogPackage,
  versions: ChangelogVersion[],
  links: ChangelogLinks,
  pending: PendingChange[] = []
) => {
  const folderUrl = `${links.repository}/blob/${links.revision}/packages/${pkg.folder}/`;
  const frontMatter = [
    "---",
    `title: ${JSON.stringify(pkg.name)}`,
    `description: ${JSON.stringify(`Release notes for ${pkg.name}.`)}`,
    `slug: ${JSON.stringify(`/changelog/${pkg.slug}`)}`,
    `sidebar_label: ${JSON.stringify(pkg.label)}`,
    `sidebar_position: ${pkg.position}`,
    // The table of contents then lists one entry per release.
    "toc_max_heading_level: 2",
    "---",
  ].join("\n");

  const intro =
    `${pkg.summary} Every release is listed here, newest first. This page is ` +
    `generated from the package's [CHANGELOG.md](${folderUrl}CHANGELOG.md), ` +
    `which [Changesets](https://github.com/changesets/changesets) writes ` +
    `when a release is made, and it is also published on ` +
    `[npm](https://www.npmjs.com/package/${pkg.name}).`;

  const sections = versions.map(({ version, suffix, body }) => {
    // The comment is how Docusaurus reads a custom heading id, since the
    // `{#id}` form is off under its `future.v4` flag.
    const heading = `## ${[version, suffix].filter(Boolean).join(" ")} {/* #${versionAnchor(version)} */}`;
    return `${heading}\n\n${escapeMdx(resolveRelativeLinks(body, folderUrl))}`;
  });

  const unreleased =
    pending.length > 0 ? [renderUnreleased(pending, folderUrl)] : [];

  return `${[frontMatter, intro, ...unreleased, ...sections].join("\n\n")}\n`;
};

/**
 * Builds the Markdown of the page at `/changelog`, which lists the packages
 * that have a changelog page, in sidebar order, so a reader can pick one. It
 * is the first page of the changelog sidebar.
 *
 * @param packages - The packages that have a page.
 * @returns The content of the page.
 */
export const renderChangelogIndex = (packages: ChangelogPackage[]) => {
  const frontMatter = [
    "---",
    'title: "Changelog"',
    'description: "Release notes for the Hookify library, its MCP server and its ESLint plugin."',
    'slug: "/changelog"',
    'sidebar_label: "Overview"',
    "sidebar_position: 0",
    "---",
  ].join("\n");

  const list = [...packages]
    .sort((a, b) => a.position - b.position)
    .map(
      ({ name, slug, summary }) => `- [\`${name}\`](./${slug}.md): ${summary}`
    )
    .join("\n");

  return `${frontMatter}\n\nWhat changed in each release of the packages published from this repository, newest first. The pages are generated from the packages' changelogs.\n\n${list}\n`;
};
