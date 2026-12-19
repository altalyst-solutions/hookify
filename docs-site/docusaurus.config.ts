import type * as Preset from "@docusaurus/preset-classic";
import type { Config } from "@docusaurus/types";

import { changelogPlugin } from "./plugins/changelog";
import { demoSourcePlugin } from "./plugins/demo-source";
import { readGitRevision } from "./plugins/git-revision";
import { hookDataPlugin } from "./plugins/hook-data";
import { remarkDemoFirst } from "./plugins/remark-demo-first";
import { remarkTableAnchors } from "./plugins/remark-table-anchors";
import { sidebarItemsGenerator } from "./plugins/sidebar-items";
import { typedocOptions } from "./plugins/typedoc/options";
import { releaseNotesPath } from "./src/lib/changelog";
import { darkCodeTheme, lightCodeTheme } from "./src/prism-themes";

/**
 * The docs are published as two channels on one GitHub Pages site:
 *
 * - `stable` (the default), at `/hookify/`: built from the latest release tag.
 *   Demos install that exact version from npm.
 * - `next`, at `/hookify/next/`: built from `main`. Demos run the library built
 *   from the same commit, so unreleased hooks can be previewed. It shows an
 *   "unreleased" banner and is hidden from search engines.
 *
 * `DOCS_CHANNEL` picks the channel. `HOOKIFY_STABLE_VERSION` is the latest
 * released version (such as `0.12.0`): stable demos install it from npm and
 * both channels show it in the version menu. When unset, for example in local
 * dev, demos install `latest`. See .github/workflows/docs-deploy.yml for how
 * both channels are built and deployed.
 */
const channel = process.env.DOCS_CHANNEL === "next" ? "next" : "stable";
const isNext = channel === "next";
const stableVersion = process.env.HOOKIFY_STABLE_VERSION || undefined;
const stableLabel = stableVersion ? `v${stableVersion}` : "Stable";

const STABLE_BASE_URL = "/hookify/";
const NEXT_BASE_URL = "/hookify/next/";

/**
 * A version-menu entry that links to the other channel. Docusaurus prefixes
 * every navbar `to`/`href` (even `pathname://` ones) with the current base URL,
 * which would turn `/hookify/` into `/hookify/next/hookify/` on the next
 * channel, so the entry is a plain `<a>` that Docusaurus leaves alone.
 *
 * @param label - The text shown in the menu.
 * @param href - The channel's base URL, such as `/hookify/next/`.
 * @param active - Whether this is the channel being viewed.
 * @returns A navbar `html` item for the dropdown.
 */
const channelMenuItem = (label: string, href: string, active: boolean) => ({
  type: "html" as const,
  value: `<a class="dropdown__link${
    active ? " dropdown__link--active" : ""
  }" href="${href}">${label}</a>`,
});

// Set HOOKIFY_LOCAL=1 (see `pnpm docs:dev:local`) to run live demos against
// the locally built library in ../packages/hookify/dist instead of the version published to npm.
// The `next` channel always does, since its hooks may not be released yet.
const useLocalHookify = isNext || process.env.HOOKIFY_LOCAL === "1";

const config: Config = {
  title: "Hookify",
  tagline: "A collection of React hooks that just work.",
  favicon: "img/favicon.ico",
  future: {
    v4: true, // Improve compatibility with the upcoming Docusaurus v4
  },
  url: "https://altalyst-solutions.github.io",
  baseUrl: isNext ? NEXT_BASE_URL : STABLE_BASE_URL,
  // Keep the unreleased docs out of search results so they never compete
  // with the stable pages.
  noIndex: isNext,

  // Read by HookDemo to pick which `@altalyst/hookify` the demos install, and
  // by HookMeta to link a hook's source at the revision the docs are built from.
  customFields: {
    docsChannel: channel,
    hookifyDemoVersion: stableVersion ?? "latest",
    hookifyGitRevision: readGitRevision(__dirname),
  },

  // GitHub pages deployment config.
  organizationName: "altalyst-solutions",
  projectName: "hookify",

  onBrokenLinks: "throw",
  // Links to a property in the API tables rely on anchors that are registered
  // by TableAnchor, so a missing one must fail the build.
  onBrokenAnchors: "throw",

  plugins: [
    ["docusaurus-plugin-typedoc", typedocOptions],
    // Turns each package's CHANGELOG.md into a page under /changelog, and adds
    // an index page that lists them.
    changelogPlugin({
      // Only the next docs list the changes that are not released yet.
      includeUnreleased: isNext,
      packages: [
        {
          folder: "hookify",
          name: "@altalyst/hookify",
          slug: "hookify",
          label: "Hookify",
          position: 1,
          summary: "The React hooks library.",
        },
        {
          folder: "hookify-mcp",
          name: "@altalyst/hookify-mcp",
          slug: "hookify-mcp",
          label: "MCP server",
          position: 2,
          summary:
            "The MCP server that gives AI coding agents the docs of every hook.",
        },
        {
          folder: "eslint-plugin-hookify",
          name: "@altalyst/eslint-plugin-hookify",
          slug: "eslint-plugin",
          label: "ESLint plugin",
          position: 3,
          summary: "The ESLint rules for Hookify.",
        },
      ],
    }),
    // Exposes each hook's metadata and gzipped size to the browser.
    hookDataPlugin,
    // Picks the library build the live demos run.
    demoSourcePlugin({ useLocal: useLocalHookify }),
  ],

  i18n: {
    defaultLocale: "en",
    locales: ["en"],
  },

  // Fixes for the navbar search on touch devices (see the file for details).
  clientModules: [require.resolve("./src/client-modules/mobile-search.ts")],

  themes: [
    [
      "@easyops-cn/docusaurus-search-local",
      {
        // Hashed file names let browsers cache the index until it changes.
        hashed: true,
        // The docs are served from the site root (see `routeBasePath`).
        docsRouteBasePath: "/",
        indexDocs: true,
        indexBlog: false,
        indexPages: true,
        language: "en",
        highlightSearchTermsOnTargetPage: true,
        searchBarShortcutHint: true,
        searchBarPosition: "right",
        explicitSearchResultPath: true,
        // The next channel is hidden from search engines with a robots
        // noindex tag, which the plugin would otherwise honour and skip
        // every page, leaving the site search empty.
        forceIgnoreNoIndex: true,
      },
    ],
  ],

  presets: [
    [
      "classic",
      {
        docs: {
          sidebarPath: "./sidebars.ts",
          // Shows each hook's demo right after its introduction.
          beforeDefaultRemarkPlugins: [remarkDemoFirst, remarkTableAnchors],
          sidebarItemsGenerator,
          routeBasePath: "/",
          breadcrumbs: false,
          // The API and changelog pages are generated, so there is nothing to
          // edit on GitHub for them.
          editUrl: ({ docPath }) =>
            docPath.startsWith("api/") || docPath.startsWith("changelog/")
              ? undefined
              : `https://github.com/altalyst-solutions/hookify/tree/main/docs-site/docs/${docPath}`,
        },
        blog: false,
        theme: {
          // Order matters: later files win ties. See each file's header.
          customCss: [
            "./src/css/tokens.css",
            "./src/css/base.css",
            "./src/css/chrome.css",
            "./src/css/content.css",
            "./src/css/layout.css",
            "./src/css/search.css",
          ],
        },
      } satisfies Preset.Options,
    ],
  ],

  themeConfig: {
    image: "img/social-card.png",
    ...(isNext && {
      announcementBar: {
        id: "next-docs",
        content: `You're viewing the docs for the next, unreleased version of Hookify. <a href="${STABLE_BASE_URL}">Go to the stable docs</a>.`,
        isCloseable: false,
      },
    }),
    colorMode: {
      respectPrefersColorScheme: true,
    },
    navbar: {
      title: "Hookify",
      logo: {
        alt: "Hookify Logo",
        src: "img/logo.svg",
      },
      items: [
        {
          type: "docSidebar",
          sidebarId: "docsSidebar",
          position: "left",
          label: "Docs",
        },
        {
          type: "docSidebar",
          sidebarId: "apiSidebar",
          position: "left",
          label: "API Reference",
        },
        {
          type: "docSidebar",
          sidebarId: "changelogSidebar",
          position: "left",
          label: "Changelog",
        },
        {
          type: "dropdown",
          label: isNext ? "Next" : stableLabel,
          position: "right",
          items: [
            channelMenuItem(
              `${stableLabel} (latest release)`,
              STABLE_BASE_URL,
              !isNext
            ),
            channelMenuItem("Next (unreleased)", NEXT_BASE_URL, isNext),
            {
              label: "Release notes",
              to: releaseNotesPath(isNext, stableVersion),
            },
          ],
        },
        {
          href: "https://www.npmjs.com/package/@altalyst/hookify",
          label: "npm",
          position: "right",
        },
        {
          href: "https://github.com/altalyst-solutions/hookify",
          label: "GitHub",
          position: "right",
        },
      ],
    },
    footer: {
      style: "light",
      links: [
        {
          title: "Docs",
          items: [
            {
              label: "Getting Started",
              to: "/getting-started",
            },
            {
              label: "Changelog",
              to: "/changelog",
            },
          ],
        },
        {
          title: "Community",
          items: [
            {
              label: "GitHub Discussions",
              href: "https://github.com/altalyst-solutions/hookify/discussions",
            },
            {
              label: "Issues",
              href: "https://github.com/altalyst-solutions/hookify/issues",
            },
          ],
        },
        {
          title: "More",
          items: [
            {
              label: "npm",
              href: "https://www.npmjs.com/package/@altalyst/hookify",
            },
            {
              label: "GitHub",
              href: "https://github.com/altalyst-solutions/hookify",
            },
          ],
        },
      ],
      copyright: `Copyright © ${new Date().getFullYear()} Altalyst Solutions. Built with Docusaurus.`,
    },
    prism: {
      theme: lightCodeTheme,
      darkTheme: darkCodeTheme,
    },
  } satisfies Preset.ThemeConfig,
};

export default config;
