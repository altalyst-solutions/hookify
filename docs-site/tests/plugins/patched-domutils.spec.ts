import { createRequire } from "node:module";

import { describe, expect, it } from "vitest";

// cheerio is not a direct dependency, so resolve the copy Docusaurus uses.
const fromSite = createRequire(import.meta.url);
const fromPreset = createRequire(
  fromSite.resolve("@docusaurus/preset-classic")
);
const fromBlog = createRequire(
  fromPreset.resolve("@docusaurus/plugin-content-blog")
);

describe("patched domutils", () => {
  // domutils is overridden to 4, which only works with cheerio while
  // patches/domutils@4.1.2.patch restores the exports it dropped.
  it("still lets cheerio run selectors", () => {
    const $ = fromBlog("cheerio").load("<ul><li>a</li>text<li>b</li></ul>");

    expect($("li:first").text()).toBe("a");
    expect($("li:not(:first)").text()).toBe("b");
  });
});
