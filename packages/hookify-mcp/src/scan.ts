import {
  type Dirent,
  readdirSync,
  readFileSync,
  realpathSync,
  statSync,
} from "node:fs";
import { isAbsolute, relative, resolve, sep } from "node:path";

/** How much the `suggest_hooks` tool reads, so one call can't take long or return a flood. */
export const SCAN_LIMITS = {
  /** The most files to scan in one call. */
  maxFiles: 200,
  /** Files larger than this many bytes are skipped. */
  maxFileBytes: 256 * 1024,
  /** The most bytes to read in one call. */
  maxTotalBytes: 4 * 1024 * 1024,
  /** The most characters of inline `code` to accept. */
  maxCodeChars: 256 * 1024,
} as const;

/** Directories that never hold code worth scanning: dependencies, build output and caches. */
const SKIPPED_DIRECTORIES = new Set([
  "node_modules",
  "dist",
  "build",
  "out",
  "coverage",
  "storybook-static",
  "bower_components",
  "vendor",
]);

/** File names the tool scans: JavaScript and TypeScript, with or without JSX. */
const SOURCE_FILE = /\.(?:[cm]?[jt]s|[jt]sx)$/i;

/** Declaration files and minified bundles hold no hand-written code. */
const GENERATED_FILE = /\.(?:d\.[cm]?ts|min\.[cm]?js)$/i;

/** A rejected path, whose message is safe to show to the model. */
export class PathError extends Error {}

/** A file the tool read. */
export interface ScannedFile {
  /** Its path from the project directory, with forward slashes. */
  path: string;
  /** Its contents. */
  source: string;
}

/** What {@link scanPaths} found. */
export interface ScanResult {
  /** The files that were read. */
  files: ScannedFile[];
  /** Files that were left out, each with the reason. */
  skipped: string[];
  /** `true` if there were more files than the limits allow. */
  truncated: boolean;
}

/**
 * Checks whether a path is the root or inside it.
 *
 * @param root - The root directory, already resolved.
 * @param target - The path to check, already resolved.
 * @returns `true` when `target` is `root` or below it.
 */
const isInside = (root: string, target: string): boolean => {
  const path = relative(root, target);
  return (
    path === "" ||
    (path !== ".." && !path.startsWith(`..${sep}`) && !isAbsolute(path))
  );
};

/**
 * Turns a path from the caller into a real path inside the project.
 *
 * It rejects paths that leave the project, either directly (`../x`, an
 * absolute path elsewhere) or through a symlink.
 *
 * @param root - The project directory, with symlinks resolved.
 * @param input - The path from the caller, relative to the project or absolute.
 * @returns The real path. It throws a {@link PathError} that says why when the
 *   path is rejected.
 */
const resolveInside = (root: string, input: string): string => {
  const resolved = resolve(root, input);
  if (!isInside(root, resolved)) {
    throw new PathError(`"${input}" is outside the project directory.`);
  }
  let real: string;
  try {
    real = realpathSync(resolved);
  } catch {
    throw new PathError(`"${input}" does not exist.`);
  }
  if (!isInside(root, real)) {
    throw new PathError(
      `"${input}" is a link that points outside the project directory.`
    );
  }
  return real;
};

/**
 * Lists the source files under a directory, in a stable order.
 *
 * It skips dependency and build directories, hidden directories, symlinks,
 * declaration files and minified bundles.
 *
 * @param directory - The directory to walk.
 * @param found - The list to add to.
 * @param limit - Stop after this many files.
 * @returns `true` when it stopped early because of the limit.
 */
const listSourceFiles = (
  directory: string,
  found: string[],
  limit: number
): boolean => {
  const entries: Dirent[] = readdirSync(directory, { withFileTypes: true });
  entries.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));

  for (const entry of entries) {
    if (entry.isSymbolicLink()) continue;
    const path = resolve(directory, entry.name);
    if (entry.isDirectory()) {
      if (SKIPPED_DIRECTORIES.has(entry.name) || entry.name.startsWith(".")) {
        continue;
      }
      if (listSourceFiles(path, found, limit)) return true;
    } else if (
      entry.isFile() &&
      SOURCE_FILE.test(entry.name) &&
      !GENERATED_FILE.test(entry.name)
    ) {
      if (found.length >= limit) return true;
      found.push(path);
    }
  }
  return false;
};

/**
 * Reads the source files at some paths.
 *
 * @param root - The project directory.
 * @param paths - Files or directories, relative to the project or absolute
 *   inside it.
 * @returns The files that were read, within {@link SCAN_LIMITS}. It throws a
 *   {@link PathError}, before reading anything, if any path is outside the
 *   project, doesn't exist, or is a file that isn't JavaScript or TypeScript.
 */
export const scanPaths = (root: string, paths: string[]): ScanResult => {
  const realRoot = realpathSync(root);

  const candidates: string[] = [];
  let truncated = false;
  for (const input of paths) {
    const real = resolveInside(realRoot, input);
    if (statSync(real).isDirectory()) {
      truncated =
        listSourceFiles(real, candidates, SCAN_LIMITS.maxFiles) || truncated;
    } else if (SOURCE_FILE.test(real)) {
      if (candidates.length < SCAN_LIMITS.maxFiles) candidates.push(real);
      else truncated = true;
    } else {
      throw new PathError(
        `"${input}" is not a JavaScript or TypeScript file (.js, .jsx, .ts, .tsx, .mjs, .cjs, .mts or .cts).`
      );
    }
  }

  const files: ScannedFile[] = [];
  const skipped: string[] = [];
  const seen = new Set<string>();
  let total = 0;
  for (const path of candidates) {
    if (seen.has(path)) continue;
    seen.add(path);
    const label = relative(realRoot, path).split(sep).join("/");

    if (statSync(path).size > SCAN_LIMITS.maxFileBytes) {
      skipped.push(
        `${label} (larger than ${SCAN_LIMITS.maxFileBytes / 1024} KB)`
      );
      continue;
    }
    const source = readFileSync(path, "utf8");
    total += source.length;
    if (total > SCAN_LIMITS.maxTotalBytes) {
      truncated = true;
      break;
    }
    files.push({ path: label, source });
  }
  return { files, skipped, truncated };
};
