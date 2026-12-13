import { execFileSync } from "node:child_process";

/**
 * Finds the git revision the docs are built from, which is what the links to
 * source files must point at: the release tag for the stable docs (CI checks
 * it out) and `main` for the next docs. The generated API reference links to
 * source lines the same way, through typedoc's `{gitRevision}`, so a hook's
 * guide and its API page show the same code.
 *
 * @param siteDir - The site folder, which is inside the repository.
 * @returns The full commit hash, or `main` when git is missing or the folder
 *   is not in a repository, such as a build from a source archive.
 */
export const readGitRevision = (siteDir: string): string => {
  try {
    return execFileSync("git", ["rev-parse", "HEAD"], {
      cwd: siteDir,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return "main";
  }
};
