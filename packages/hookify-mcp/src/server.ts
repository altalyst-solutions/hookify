import { createRequire } from "node:module";

import { McpServer } from "@modelcontextprotocol/server";
import * as z from "zod";

import {
  findHook,
  hooksData,
  installedHookifyVersion,
  suggestNames,
  versionNote,
} from "./data.ts";
import { detectPatterns } from "./detect/index.ts";
import {
  formatHook,
  formatHookList,
  formatSearchResults,
  formatSuggestions,
  type LocatedFinding,
  withNote,
} from "./format.ts";
import { PathError, SCAN_LIMITS, scanPaths } from "./scan.ts";
import { searchHooks } from "./search.ts";
import type { HookCategory, HooksData } from "./types.ts";

/** This package's version, reported to clients during initialization. */
const { version: SERVER_VERSION } = createRequire(import.meta.url)(
  "../package.json"
) as { version: string };

/** Every category, for validating `list_hooks` input. */
const CATEGORIES = [
  "state",
  "timing",
  "async",
  "dom",
  "browser",
  "lifecycle",
  "refs",
] as const satisfies readonly HookCategory[];

/** No tool changes anything or reaches the network. */
const READ_ONLY = {
  readOnlyHint: true,
  idempotentHint: true,
  openWorldHint: false,
} as const;

/** Options for {@link createServer}. */
export interface CreateServerOptions {
  /** The hook data to serve. Default is the data generated at build time. */
  data?: HooksData;
  /**
   * The project directory. It is where `suggest_hooks` reads files from, and
   * where the installed `@altalyst/hookify` version is read to warn when it
   * differs from the data's. Default is `process.cwd()`.
   */
  cwd?: string;
}

/**
 * Wraps text in a tool result.
 *
 * @param text - The response text.
 * @param isError - Mark the result as an error the model can read and act on.
 *   Default is `false`.
 * @returns A tool result with one text block.
 */
const textResult = (text: string, isError = false) => ({
  content: [{ type: "text" as const, text }],
  ...(isError ? { isError: true } : {}),
});

/**
 * Creates the hookify MCP server with its four tools: `list_hooks`,
 * `get_hook`, `find_hook` and `suggest_hooks`.
 *
 * @param options - The data to serve and the project directory.
 * @returns A server ready to be connected to a transport.
 */
export const createServer = (options: CreateServerOptions = {}) => {
  const { data = hooksData, cwd } = options;
  const note = versionNote(installedHookifyVersion(cwd), data.hookifyVersion);
  const server = new McpServer({ name: "hookify", version: SERVER_VERSION });

  server.registerTool(
    "list_hooks",
    {
      title: "List hookify hooks",
      description:
        "List the React hooks in @altalyst/hookify, one line each, grouped by category. Use it to browse; use find_hook to search by use case.",
      inputSchema: z.object({
        category: z
          .enum(CATEGORIES)
          .optional()
          .describe("Only list hooks in this category."),
        includeDeprecated: z
          .boolean()
          .optional()
          .describe("Also list deprecated hooks. Default is false."),
      }),
      annotations: READ_ONLY,
    },
    async ({ category, includeDeprecated }) =>
      textResult(
        withNote(formatHookList(data, { category, includeDeprecated }), note)
      )
  );

  server.registerTool(
    "get_hook",
    {
      title: "Get a hookify hook",
      description:
        "Get everything needed to use one @altalyst/hookify hook correctly: its signature, parameters, option and return types with defaults, when to use it, behavior details, the test fakes that fake its browser APIs, and its docs link. Set includeAllExamples to true to return every documented example instead of only the first.",
      inputSchema: z.object({
        name: z
          .string()
          .min(1)
          .describe(
            "The hook name, such as useDebouncedValue (the docs slug use-debounced-value also works)."
          ),
        includeAllExamples: z
          .boolean()
          .optional()
          .describe(
            "Include every documented example instead of only the first. Default is false."
          ),
      }),
      annotations: READ_ONLY,
    },
    async ({ name, includeAllExamples }) => {
      const hook = findHook(name, data);
      if (!hook) {
        return textResult(
          `No hook named "${name}" in @altalyst/hookify ${data.hookifyVersion}. Did you mean ${suggestNames(name, 3, data).join(", ")}? Call find_hook to search by use case, or list_hooks to see them all.`,
          true
        );
      }
      return textResult(
        withNote(formatHook(hook, data, { includeAllExamples }), note)
      );
    }
  );

  server.registerTool(
    "find_hook",
    {
      title: "Find a hookify hook",
      description:
        'Recommend @altalyst/hookify hooks for a problem described in plain language, such as "debounce a search input" or "close a dropdown when clicking outside". Returns the best matches with the use case each one fits.',
      inputSchema: z.object({
        query: z
          .string()
          .min(1)
          .describe("What you want to do, in plain language."),
        limit: z
          .number()
          .int()
          .min(1)
          .max(10)
          .optional()
          .describe("How many hooks to return, 1 to 10. Default is 3."),
      }),
      annotations: READ_ONLY,
    },
    async ({ query, limit }) =>
      textResult(
        withNote(
          formatSearchResults(query, searchHooks(query, data, limit), data),
          note
        )
      )
  );

  server.registerTool(
    "suggest_hooks",
    {
      title: "Suggest hookify hooks for existing code",
      description: `Scan existing React code for hand-written logic that an @altalyst/hookify hook could replace, such as a debounce built from setTimeout, an effect that adds and removes an event listener, setInterval in an effect, an IntersectionObserver, a matchMedia listener, localStorage mirrored into state, or a ref that holds the previous value. Pass either code (a string) or paths (files or directories in the project). Returns each place with its file and line, the pattern, the suggested hook with the reason, and the hook's first example. The suggestions are heuristics: review each before replacing code. It only reads files; it never changes them. Directories are scanned for .js, .jsx, .ts, .tsx, .mjs, .cjs, .mts and .cts files, skipping node_modules, build output, hidden directories and symlinks, up to ${SCAN_LIMITS.maxFiles} files.`,
      inputSchema: z.object({
        code: z
          .string()
          .optional()
          .describe(
            `Source code to scan, such as one component or a whole file, up to ${SCAN_LIMITS.maxCodeChars / 1024} KB. Use this or paths, not both.`
          ),
        paths: z
          .array(z.string().min(1))
          .min(1)
          .max(50)
          .optional()
          .describe(
            "Files or directories to scan, relative to the project directory. Paths outside it are rejected. Use this or code, not both."
          ),
        filename: z
          .string()
          .optional()
          .describe(
            "With code: the file's name, such as Search.tsx. A .ts name means the code has no JSX. Optional."
          ),
        minConfidence: z
          .enum(["medium", "high"])
          .optional()
          .describe(
            'Use "high" to only list matches where the whole hand-written pattern, including its cleanup, was found. Default is "medium", which lists every match.'
          ),
      }),
      annotations: READ_ONLY,
    },
    async ({ code, paths, filename, minConfidence }) => {
      if ((code === undefined) === (paths === undefined)) {
        return textResult(
          "Pass either code (a string) or paths (files or directories), not both and not neither.",
          true
        );
      }

      const sources: { path: string; source: string }[] = [];
      let skipped: string[] = [];
      let truncated = false;

      if (code !== undefined) {
        if (code.length > SCAN_LIMITS.maxCodeChars) {
          return textResult(
            `The code is ${code.length.toLocaleString("en-US")} characters; the limit is ${SCAN_LIMITS.maxCodeChars.toLocaleString("en-US")}. Pass one component at a time, or use paths.`,
            true
          );
        }
        sources.push({ path: "code", source: code });
      } else {
        try {
          const scan = scanPaths(cwd ?? process.cwd(), paths ?? []);
          sources.push(
            ...scan.files.map(({ path, source }) => ({ path, source }))
          );
          ({ skipped, truncated } = scan);
        } catch (error) {
          if (error instanceof PathError) {
            return textResult(error.message, true);
          }
          throw error;
        }
      }

      const findings: LocatedFinding[] = [];
      const unparsed: string[] = [];
      for (const { path, source } of sources) {
        const result = detectPatterns(source, {
          filename: code !== undefined ? filename : path,
        });
        if (result.parseError !== undefined) {
          unparsed.push(`${path} (${result.parseError.split("\n")[0]})`);
        }
        for (const finding of result.findings) {
          if (minConfidence === "high" && finding.confidence !== "high") {
            continue;
          }
          findings.push({ ...finding, file: path });
        }
      }

      return textResult(
        withNote(
          formatSuggestions(
            findings,
            { scanned: sources.length, skipped, unparsed, truncated },
            data
          ),
          note
        )
      );
    }
  );

  return server;
};
