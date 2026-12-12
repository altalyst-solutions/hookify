import path from "node:path";

import { describe, expect, it } from "vitest";

import { demoSourcePlugin } from "../../plugins/demo-source";

const SITE_DIR = "/repo/docs-site";

/**
 * Runs the plugin's `configureWebpack` step with a fake webpack config.
 *
 * @param useLocal - Whether the demos run the locally built library.
 * @param config - The webpack config the plugin receives.
 * @returns The alias it adds, and the config it may have changed.
 */
const configure = (
  useLocal: boolean,
  config: Record<string, unknown> = {}
): { alias: Record<string, string>; config: Record<string, unknown> } => {
  const plugin = demoSourcePlugin({ useLocal })({ siteDir: SITE_DIR } as never);
  const result = plugin.configureWebpack?.(
    config as never,
    false,
    undefined as never,
    undefined as never
  ) as { resolve: { alias: Record<string, string> } };
  return { alias: result.resolve.alias, config };
};

describe("demoSourcePlugin", () => {
  it("points the alias at the locally built library when asked to", () => {
    expect(configure(true).alias["@hookify-local-source"]).toBe(
      path.resolve(SITE_DIR, "../packages/hookify/dist/hookify.js")
    );
  });

  it("points the alias at an empty file to use the npm version", () => {
    expect(configure(false).alias["@hookify-local-source"]).toBe(
      path.resolve(SITE_DIR, "plugins/demo-source/empty.js")
    );
  });

  it("keys the build cache by the demo source", () => {
    const local = configure(true, {
      cache: { version: "v1" },
      experiments: { cache: { version: "v2" } },
    }).config as {
      cache: { version: string };
      experiments: { cache: { version: string } };
    };
    const npm = configure(false, { cache: { version: "v1" } }).config as {
      cache: { version: string };
    };

    expect(local.cache.version).toBe("v1-demo-local");
    expect(local.experiments.cache.version).toBe("v2-demo-local");
    expect(npm.cache.version).toBe("v1-demo-npm");
  });

  it("leaves a config without a cache alone", () => {
    expect(configure(false, { cache: false }).config).toEqual({ cache: false });
  });
});
