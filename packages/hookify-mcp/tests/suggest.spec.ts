import {
  mkdirSync,
  mkdtempSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import { Client, InMemoryTransport } from "@modelcontextprotocol/client";
import { afterEach, describe, expect, it } from "vitest";

import { hooksData } from "../src/data.ts";
import { MAX_SUGGESTIONS_CHARS } from "../src/format.ts";
import { SCAN_LIMITS } from "../src/scan.ts";
import { createServer, type CreateServerOptions } from "../src/server.ts";

/** Clients and temp directories to clean up after each test. */
const cleanups: (() => Promise<void> | void)[] = [];

afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup();
});

/**
 * Connects a client to a fresh server over an in-memory transport.
 *
 * @param options - Options for the server.
 * @returns The connected client.
 */
const connect = async (options?: CreateServerOptions) => {
  const [clientTransport, serverTransport] =
    InMemoryTransport.createLinkedPair();
  const server = createServer(options);
  const client = new Client({ name: "test", version: "1.0.0" });
  await server.connect(serverTransport);
  await client.connect(clientTransport);
  cleanups.push(() => client.close());
  return client;
};

/**
 * Calls `suggest_hooks` and returns its text and error flag.
 *
 * @param client - A connected client.
 * @param args - The tool arguments.
 * @returns The first text block and whether the result is an error.
 */
const suggest = async (client: Client, args: Record<string, unknown>) => {
  const result = await client.callTool({
    name: "suggest_hooks",
    arguments: args,
  });
  const [block] = result.content as { type: string; text: string }[];
  return { text: block.text, isError: result.isError === true };
};

/**
 * Creates a temporary directory that is removed after the test.
 *
 * @returns Its real path, so tests can compare paths on macOS, where the
 *   temp directory is a symlink.
 */
const makeDir = () => {
  const dir = realpathSync(mkdtempSync(join(tmpdir(), "hookify-suggest-")));
  cleanups.push(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
};

/**
 * Writes files into a directory, creating folders as needed.
 *
 * @param dir - The directory.
 * @param files - File contents by path from `dir`.
 */
const writeFiles = (dir: string, files: Record<string, string>) => {
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), content);
  }
};

/** A component that hand-writes an interval, so it should get a `useInterval` suggestion. */
const INTERVAL = `
export const Clock = () => {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  return <p>{now}</p>;
};`;

/** The same, without clearing the interval, which is a medium-confidence match. */
const LEAKY_INTERVAL = `
export const Clock = () => {
  useEffect(() => {
    setInterval(tick, 1000);
  }, []);
  return null;
};`;

/** Code with nothing to replace. */
const CLEAN = `export const add = (a: number, b: number) => a + b;`;

describe("suggest_hooks", () => {
  it("is read-only and described for agents", async () => {
    const client = await connect();
    const { tools } = await client.listTools();
    const tool = tools.find((entry) => entry.name === "suggest_hooks");
    expect(tool?.annotations).toMatchObject({
      readOnlyHint: true,
      idempotentHint: true,
      openWorldHint: false,
    });
    expect(tool?.description).toContain("never changes them");
  });

  describe("with code", () => {
    it("suggests a hook with where, why and an example", async () => {
      const { text, isError } = await suggest(await connect(), {
        code: INTERVAL,
        filename: "Clock.tsx",
      });

      expect(isError).toBe(false);
      expect(text).toMatch(
        /^Found 1 place in 1 file where @altalyst\/hookify /
      );
      expect(text).toContain("## useInterval (1 place)");
      expect(text).toContain(
        "- code:4-7 (high confidence, interval-in-effect): Starts a setInterval in an effect and clears it in the cleanup;"
      );
      expect(text).toMatch(/Example:\n```tsx?\n/);
      expect(text).toContain('Call get_hook with "useInterval"');
    });

    it("groups several places under one hook and several hooks in order", async () => {
      const code = `
        const A = () => {
          useEffect(() => {
            const id = setInterval(a, 1000);
            return () => clearInterval(id);
          }, []);
          useEffect(() => {
            window.addEventListener("resize", onResize);
            return () => window.removeEventListener("resize", onResize);
          }, []);
          useEffect(() => {
            const id = setInterval(b, 2000);
            return () => clearInterval(id);
          }, []);
        };`;
      const { text } = await suggest(await connect(), { code });

      expect(text).toMatch(/^Found 3 places /);
      expect(text).toContain("## useInterval (2 places)");
      expect(text).toContain("## useEventListener (1 place)");
      expect(text.indexOf("## useInterval")).toBeLessThan(
        text.indexOf("## useEventListener")
      );
    });

    it("shows each hook's first documented example, taken from the hook data", async () => {
      const { text } = await suggest(await connect(), { code: INTERVAL });
      const example = hooksData.hooks.find(
        (hook) => hook.name === "useInterval"
      )!.examples[0];
      expect(text).toContain(example);
    });

    it("keeps medium matches unless asked for high confidence only", async () => {
      const client = await connect();
      const all = await suggest(client, { code: LEAKY_INTERVAL });
      expect(all.text).toContain("(medium confidence, interval-in-effect)");

      const high = await suggest(client, {
        code: LEAKY_INTERVAL,
        minConfidence: "high",
      });
      expect(high.text).toMatch(/^No hand-written code/);
    });

    it("says so when there is nothing to replace", async () => {
      const { text, isError } = await suggest(await connect(), {
        code: CLEAN,
      });
      expect(isError).toBe(false);
      expect(text).toMatch(
        /^No hand-written code that a @altalyst\/hookify \S+ hook could replace was found in 1 file\./
      );
    });

    it("uses the file name to decide how to parse", async () => {
      const code = `
        export const useTick = () => {
          useEffect(() => {
            const id = setInterval(tick, 1000);
            return () => clearInterval(id);
          }, []);
          return <number>count;
        };`;
      const { text } = await suggest(await connect(), {
        code,
        filename: "use-tick.ts",
      });
      expect(text).toContain("## useInterval");
    });

    it("reports code that can't be parsed without failing", async () => {
      const { text, isError } = await suggest(await connect(), {
        code: "const = ;;; {{{",
      });
      expect(isError).toBe(false);
      expect(text).toMatch(/Couldn't parse: code \(/);
    });

    it("rejects code over the size limit", async () => {
      const { text, isError } = await suggest(await connect(), {
        code: "a".repeat(SCAN_LIMITS.maxCodeChars + 1),
      });
      expect(isError).toBe(true);
      expect(text).toContain("the limit is");
    });
  });

  describe("arguments", () => {
    it("needs exactly one of code and paths", async () => {
      const client = await connect();
      for (const args of [{}, { code: CLEAN, paths: ["src"] }]) {
        const { text, isError } = await suggest(client, args);
        expect(isError).toBe(true);
        expect(text).toContain("either code");
      }
    });

    it("rejects an empty path list and empty paths", async () => {
      const client = await connect();
      expect((await suggest(client, { paths: [] })).isError).toBe(true);
      expect((await suggest(client, { paths: [""] })).isError).toBe(true);
    });
  });

  describe("with paths", () => {
    it("scans a directory and reports each file's findings with its path", async () => {
      const dir = makeDir();
      writeFiles(dir, {
        "src/Clock.tsx": INTERVAL,
        "src/nested/Leaky.tsx": LEAKY_INTERVAL,
        "src/math.ts": CLEAN,
      });

      const { text, isError } = await suggest(await connect({ cwd: dir }), {
        paths: ["src"],
      });

      expect(isError).toBe(false);
      expect(text).toMatch(/^Found 2 places in 3 files /);
      expect(text).toContain("src/Clock.tsx:4-7 (high confidence");
      expect(text).toContain("src/nested/Leaky.tsx:3-5 (medium confidence");
    });

    it("scans a single file and accepts an absolute path inside the project", async () => {
      const dir = makeDir();
      writeFiles(dir, { "Clock.tsx": INTERVAL });
      const client = await connect({ cwd: dir });

      const relative = await suggest(client, { paths: ["Clock.tsx"] });
      const absolute = await suggest(client, {
        paths: [join(dir, "Clock.tsx")],
      });
      expect(relative.text).toContain("Clock.tsx:4-7");
      expect(absolute.text).toBe(relative.text);
    });

    it("scans a file listed twice, and a directory with a file in it, once", async () => {
      const dir = makeDir();
      writeFiles(dir, { "src/Clock.tsx": INTERVAL });
      const { text } = await suggest(await connect({ cwd: dir }), {
        paths: ["src", "src/Clock.tsx", "src/Clock.tsx"],
      });
      expect(text).toMatch(/^Found 1 place in 1 file /);
    });

    it("skips dependencies, build output, hidden folders, declaration files, bundles and links", async () => {
      const dir = makeDir();
      const outside = makeDir();
      writeFiles(dir, {
        "src/Clock.tsx": INTERVAL,
        "node_modules/lib/index.js": INTERVAL,
        "dist/bundle.js": INTERVAL,
        "build/main.js": INTERVAL,
        ".next/page.js": INTERVAL,
        "src/types.d.ts": INTERVAL,
        "src/app.min.js": INTERVAL,
        "src/notes.md": INTERVAL,
      });
      writeFiles(outside, { "Clock.tsx": INTERVAL });
      symlinkSync(outside, join(dir, "src/linked"));
      symlinkSync(join(outside, "Clock.tsx"), join(dir, "src/linked.tsx"));

      const { text } = await suggest(await connect({ cwd: dir }), {
        paths: ["."],
      });

      expect(text).toMatch(/^Found 1 place in 1 file /);
      expect(text).toContain("src/Clock.tsx");
      expect(text).not.toMatch(/node_modules|dist\/|build\/|\.next|linked/);
    });

    it("skips files over the size limit and says which", async () => {
      const dir = makeDir();
      writeFiles(dir, {
        "Clock.tsx": INTERVAL,
        "Big.tsx": `${INTERVAL}\n// ${"x".repeat(SCAN_LIMITS.maxFileBytes)}`,
      });
      const { text } = await suggest(await connect({ cwd: dir }), {
        paths: ["."],
      });
      expect(text).toMatch(/^Found 1 place in 1 file /);
      expect(text).toContain("Skipped: Big.tsx (larger than 256 KB).");
    });

    it("stops at the file limit and says so", async () => {
      const dir = makeDir();
      const files: Record<string, string> = {};
      for (let index = 0; index < SCAN_LIMITS.maxFiles + 5; index++) {
        files[`src/f${String(index).padStart(3, "0")}.ts`] = CLEAN;
      }
      writeFiles(dir, files);

      const { text } = await suggest(await connect({ cwd: dir }), {
        paths: ["src"],
      });
      expect(text).toContain(`in ${SCAN_LIMITS.maxFiles} files.`);
      expect(text).toContain("Stopped early");
    });

    it("lists files that can't be parsed and keeps the rest", async () => {
      const dir = makeDir();
      writeFiles(dir, {
        "Clock.tsx": INTERVAL,
        "broken.ts": "const = ;;; {{{",
      });
      const { text } = await suggest(await connect({ cwd: dir }), {
        paths: ["."],
      });
      expect(text).toMatch(/^Found 1 place in 2 files /);
      expect(text).toMatch(/Couldn't parse: broken\.ts \(/);
    });

    it("never returns the contents of the files it scans", async () => {
      const dir = makeDir();
      writeFiles(dir, {
        "Clock.tsx": `${INTERVAL}\nconst SECRET = "hunter2-do-not-leak";`,
      });
      const { text } = await suggest(await connect({ cwd: dir }), {
        paths: ["Clock.tsx"],
      });
      expect(text).not.toContain("hunter2");
    });
  });

  describe("path safety", () => {
    /**
     * Calls the tool with paths and checks that they were rejected.
     *
     * @param dir - The project directory.
     * @param paths - The paths.
     * @param reason - What the error should say.
     */
    const expectRejected = async (
      dir: string,
      paths: string[],
      reason: RegExp
    ) => {
      const { text, isError } = await suggest(await connect({ cwd: dir }), {
        paths,
      });
      expect(isError, paths.join(",")).toBe(true);
      expect(text, paths.join(",")).toMatch(reason);
      expect(text).not.toContain("Found");
    };

    it("rejects paths that climb out of the project", async () => {
      const parent = makeDir();
      const dir = join(parent, "project");
      writeFiles(parent, { "secret.ts": INTERVAL });
      writeFiles(dir, { "src/Clock.tsx": INTERVAL });

      await expectRejected(dir, ["../secret.ts"], /outside the project/);
      await expectRejected(dir, ["src/../../secret.ts"], /outside the project/);
      await expectRejected(dir, [".."], /outside the project/);
      await expectRejected(dir, ["../project/../secret.ts"], /outside/);
    });

    it("rejects absolute paths outside the project", async () => {
      const dir = makeDir();
      const other = makeDir();
      writeFiles(other, { "secret.ts": INTERVAL });

      await expectRejected(
        dir,
        [join(other, "secret.ts")],
        /outside the project/
      );
      await expectRejected(dir, [other], /outside the project/);
      await expectRejected(dir, ["/"], /outside the project/);
    });

    it("rejects a sibling folder that only shares the project's name as a prefix", async () => {
      const parent = makeDir();
      const dir = join(parent, "app");
      writeFiles(dir, { "a.ts": CLEAN });
      writeFiles(parent, { "app-secret/a.ts": INTERVAL });

      await expectRejected(dir, ["../app-secret/a.ts"], /outside the project/);
    });

    it("rejects a link that points outside the project", async () => {
      const dir = makeDir();
      const outside = makeDir();
      writeFiles(outside, { "secret.ts": INTERVAL });
      symlinkSync(join(outside, "secret.ts"), join(dir, "linked.ts"));
      symlinkSync(outside, join(dir, "linked-dir"));

      await expectRejected(dir, ["linked.ts"], /link that points outside/);
      await expectRejected(dir, ["linked-dir"], /link that points outside/);
    });

    it("accepts a link that stays inside the project", async () => {
      const dir = makeDir();
      writeFiles(dir, { "real/Clock.tsx": INTERVAL });
      symlinkSync(join(dir, "real/Clock.tsx"), join(dir, "alias.tsx"));

      const { text, isError } = await suggest(await connect({ cwd: dir }), {
        paths: ["alias.tsx"],
      });
      expect(isError).toBe(false);
      expect(text).toContain("real/Clock.tsx:4-7");
    });

    it("rejects paths that don't exist and files that aren't source code", async () => {
      const dir = makeDir();
      writeFiles(dir, { ".env": "TOKEN=abc", "README.md": "# hi" });

      await expectRejected(dir, ["missing.ts"], /does not exist/);
      await expectRejected(
        dir,
        [".env"],
        /not a JavaScript or TypeScript file/
      );
      await expectRejected(
        dir,
        ["README.md"],
        /not a JavaScript or TypeScript/
      );
    });

    it("rejects a path with a null byte", async () => {
      const dir = makeDir();
      await expectRejected(dir, ["a\0b.ts"], /does not exist/);
    });

    it("reads nothing when any path is rejected", async () => {
      const dir = makeDir();
      writeFiles(dir, { "Clock.tsx": INTERVAL });
      await expectRejected(dir, ["Clock.tsx", "../nope.ts"], /outside/);
    });
  });

  describe("response", () => {
    it("lists at most eight places per hook and counts the rest", async () => {
      const effects = Array.from(
        { length: 11 },
        (_, index) => `
          useEffect(() => {
            const id = setInterval(tick${index}, 1000);
            return () => clearInterval(id);
          }, []);`
      ).join("");
      const { text } = await suggest(await connect(), {
        code: `const A = () => {${effects}};`,
      });

      expect(text).toContain("## useInterval (11 places)");
      expect(text.match(/^- code:/gm)).toHaveLength(8);
      expect(text).toContain("- and 3 more.");
    });

    it("stays under the size limit and says what it left out", async () => {
      const huge = "x".repeat(MAX_SUGGESTIONS_CHARS / 2);
      const data = {
        ...hooksData,
        hooks: hooksData.hooks.map((hook) =>
          ["useInterval", "useEventListener", "useMounted"].includes(hook.name)
            ? { ...hook, examples: [huge] }
            : hook
        ),
      };
      const code = `
        const A = () => {
          const mounted = useRef(false);
          useEffect(() => {
            mounted.current = true;
            return () => { mounted.current = false; };
          }, []);
          useEffect(() => {
            const id = setInterval(tick, 1000);
            return () => clearInterval(id);
          }, []);
          useEffect(() => {
            window.addEventListener("resize", onResize);
            return () => window.removeEventListener("resize", onResize);
          }, []);
        };`;
      const { text } = await suggest(await connect({ data }), { code });

      expect(text.length).toBeLessThan(MAX_SUGGESTIONS_CHARS * 1.1);
      expect(text).toMatch(/\d+ more hooks? omitted/);
      expect(text).toContain("Found 3 places");
    });

    it("keeps the version mismatch note", async () => {
      const dir = makeDir();
      writeFiles(dir, {
        "node_modules/@altalyst/hookify/package.json": JSON.stringify({
          name: "@altalyst/hookify",
          version: "0.1.0",
        }),
        "Clock.tsx": INTERVAL,
      });
      const { text } = await suggest(await connect({ cwd: dir }), {
        paths: ["Clock.tsx"],
      });
      expect(text).toMatch(
        /^Note: this project has @altalyst\/hookify 0\.1\.0/
      );
      expect(text).toContain("## useInterval");
    });
  });
});
