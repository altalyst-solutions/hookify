/**
 * Makes the id of a release heading on a changelog page from its version,
 * matching the release tags: `0.15.2` becomes `v0.15.2`. The changelog plugin
 * gives each release heading this id, and links to a release use it.
 *
 * @param version - The version number, such as `0.15.2`.
 * @returns The heading id, such as `v0.15.2`.
 */
export const versionAnchor = (version: string) => `v${version}`;

/**
 * Finds the page the version menu's "Release notes" entry opens: the library's
 * changelog, at the heading of the latest release when the docs are for that
 * release. The next channel has no single release to point at, and a local
 * build may not know the version, so those open the top of the page.
 *
 * @param isNext - Whether the docs are the next, unreleased channel.
 * @param stableVersion - The latest released version, such as `0.15.2`, if known.
 * @returns A path inside the docs, which Docusaurus prefixes with the base URL.
 */
export const releaseNotesPath = (isNext: boolean, stableVersion?: string) =>
  !isNext && stableVersion
    ? `/changelog/hookify#${versionAnchor(stableVersion)}`
    : "/changelog/hookify";
