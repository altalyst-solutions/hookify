import path from "node:path";

import type { LoadContext, Plugin } from "@docusaurus/types";

/** Options for {@link demoSourcePlugin}. */
interface DemoSourceOptions {
  /**
   * Whether to run the library built in `packages/hookify/dist` instead of the
   * version published to npm.
   */
  useLocal: boolean;
}

/**
 * Chooses which build of `@altalyst/hookify` the live demos run, by pointing
 * the `@hookify-local-source` alias at either the locally built library or an
 * empty file. `HookDemo` imports the alias with raw-loader: when it is empty,
 * the demos install the published version from npm instead.
 *
 * @param options - See {@link DemoSourceOptions}.
 * @returns A plugin factory for the site config.
 */
export const demoSourcePlugin =
  (options: DemoSourceOptions) =>
  (context: LoadContext): Plugin => ({
    name: "hookify-local-demo-source",
    configureWebpack: (config) => {
      // Docusaurus's persistent cache version ignores plugin aliases, so a
      // cache warmed by one demo source would keep serving it after
      // switching (for example `docs:dev` then `docs:dev:local`, or the
      // stable and next builds). Key the cache by the demo source too.
      const demoSource = options.useLocal ? "local" : "npm";
      const caches = [
        config.cache,
        (config.experiments as { cache?: unknown } | undefined)?.cache,
      ];
      for (const cache of caches) {
        if (cache && typeof cache === "object" && "version" in cache) {
          cache.version = `${String(cache.version)}-demo-${demoSource}`;
        }
      }

      return {
        resolve: {
          alias: {
            "@hookify-local-source": options.useLocal
              ? path.resolve(
                  context.siteDir,
                  "../packages/hookify/dist/hookify.js"
                )
              : path.resolve(context.siteDir, "plugins/demo-source/empty.js"),
          },
        },
      };
    },
  });
