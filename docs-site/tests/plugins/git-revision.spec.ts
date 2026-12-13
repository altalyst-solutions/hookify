import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { readGitRevision } from "../../plugins/git-revision";

describe("readGitRevision", () => {
  it("returns the full commit hash of the repository the site is in", () => {
    expect(readGitRevision(path.resolve(__dirname, "../.."))).toMatch(
      /^[0-9a-f]{40}$/
    );
  });

  it("falls back to main outside a repository", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "no-git-"));

    try {
      expect(readGitRevision(dir)).toBe("main");
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it("falls back to main when the folder does not exist", () => {
    expect(readGitRevision("/definitely/not/a/folder")).toBe("main");
  });
});
