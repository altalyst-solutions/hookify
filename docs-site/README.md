# Hookify docs site

The documentation site of Hookify, built with [Docusaurus](https://docusaurus.io/). It is a private package of the pnpm workspace, so every command below is run from the repository root, with pnpm and the Node version in `.nvmrc`.

## Installation

```bash
pnpm install
```

## Local Development

```bash
pnpm docs:dev
```

This starts a local development server. Most changes are reflected live without having to restart the server. The library is built from this repository, so run `pnpm build` once first: the docs build and the type checking read the library's `dist/`.

### Previewing unreleased hooks in live demos

By default, `HookDemo` runs the **published** `@altalyst/hookify` from npm, so new or changed hooks don't appear in demos until released. To run demos against the local library build:

```bash
pnpm docs:dev:local   # builds the library, then starts the docs with HOOKIFY_LOCAL=1
pnpm watch            # optional, in another terminal: rebuild on changes
```

With `HOOKIFY_LOCAL=1`, the `plugins/demo-source` plugin aliases `@hookify-local-source` to `../packages/hookify/dist/hookify.js`, and `HookDemo` injects it into the sandbox as a virtual `@altalyst/hookify` package. Without it the alias points to an empty file and the npm version is used. Edits to the library's `src/` reach the demos only while `pnpm watch` is running. The build cache is kept separately for each demo source, so switching between `docs:dev` and `docs:dev:local` never serves the other mode's demos.

### Types for `@altalyst/hookify`

The docs site depends on the library as a workspace package, so the example components and `pnpm -F docs-site typecheck` see the current API, including unreleased hooks, through the library's `dist/*.d.ts`. Run `pnpm build` first (or keep `pnpm watch` running); without `dist/` the import can't be resolved. This only affects type-checking, not the Docusaurus bundle or the demos.

### Hook page layout

Write each hook page in the order the contributor guide describes (introduction, `## When to use it`, `## Demo`, `## Signature`, ...). At build time, `plugins/remark-demo-first.ts` moves the `## Demo` section in front of the first `##` section, so readers see the live demo first; the table of contents follows the rendered order. Below the content, `RelatedHooks` shows a card for each hook named in the page's `related` front matter, and the header row above the title (`HookMeta`) shows the category, size and links. The Source link points at the git revision the docs are built from (the `hookifyGitRevision` custom field, read by `plugins/git-revision.ts`), like the API pages' "Defined in" links, so the stable docs link to the released code rather than to `main`. Pages without a `## Demo` section, such as deprecated hooks, are left as written.

### API reference

The pages under `/api` are generated from the TypeScript source by `docusaurus-plugin-typedoc` into `docs/api` (gitignored, never edit it). The typedoc options in `plugins/typedoc/options.ts` render parameters and properties as tables and signatures as code blocks, link each symbol to its line on GitHub at the commit the docs are built from, and title each page with just the symbol name. `plugins/sidebar-items.ts` tidies the sidebar labels, and the typedoc plugin `plugins/typedoc/api-meta.mjs` writes the kind, source link and `@deprecated` text of each symbol into the front matter of its page, which the `ApiMeta` header (kind, category and guide link, source link and a deprecation banner) reads the same way `HookMeta` reads a hook page. The guide link comes from the file the symbol is defined in. `plugins/typedoc/signature-theme.mjs` registers a typedoc theme (the `theme: "hookify"` option) that draws the signature of a function, constant or type alias with the `ApiSignature` component, so the types in it link to their own API pages and long parameter lists go one per line, with a copy button that copies the text as shown (it needs the browser clipboard API, which exists on HTTPS and localhost, so there is no fallback); a signature it cannot describe keeps the default code block. The `remarkTableAnchors` plugin turns the `<a id="...">` anchors in the tables into a component that registers the id with Docusaurus, so links to a property (such as `UseFrecencyOptions.halfLifeMs`) pass the broken anchor check.

### Live demo theme

The preview of a live demo is a cross-origin iframe, so the site's CSS cannot reach it. `HookDemo` adds two hidden files to every sandbox instead (`src/components/HookDemo/sandbox-theme.ts`): `/hookify-theme.css`, a stylesheet for plain elements in the site's colours for the current mode, and an `/index.tsx` that imports it before `./styles.css`, so a demo that ships its own `styles.css` (such as `use-outside-click`) still wins. The sheet also sets `color-scheme`, so system colours (`Canvas`, `GrayText`), form controls and scrollbars follow the mode, and the preview changes when the site's colour mode does. Demos are therefore written with plain elements and no light-only colours: `opacity` for muted text, translucent tints for status backgrounds, and `light-dark()` for coloured text, with at least 4.5:1 contrast in both modes. System `GrayText` is not used for muted text, because it is a fixed mid grey that is too dim on tinted backgrounds in dark mode.

The code editor, tabs, buttons and console around a demo use Sandpack's own light and dark themes with a few colours overridden (`getEditorTheme` in the same file): the line numbers, inactive tabs, icons, active tab, error messages, comments and a few syntax colours were below 4.5:1 on their surface. Sandpack merges a partial theme over its default and picks light or dark from `surface1`, so each override sets it. After changing any of these colours, check the contrast of the editor, tabs and console in both modes rather than only the demo.

### Search on phones

Search is the `@easyops-cn/docusaurus-search-local` plugin. Below 577 px it shows only an icon until it is tapped, and a few things are changed for touch devices (all in `src/css/search.css`, plus `src/client-modules/mobile-search.ts`):

- The field uses 16 px text on tablets and phones, because iOS Safari zooms into any focused field under 16 px.
- While it is focused on a phone, the field takes the whole navbar row (the logo and menu button are hidden), the results panel uses the same width, and the page behind is dimmed.
- The results panel scrolls inside itself and its height follows the visible area, which the client module publishes as `--visual-viewport-height`, because the iOS keyboard covers the page without changing `100vh`.
- Tapping the page outside the search closes it, since iOS Safari keeps a field focused when a non-interactive part of the page is tapped.
- The hidden text-measuring `pre` that the autocomplete library adds is hidden, because it made the page scroll sideways after the field collapsed with text in it.

The search index only exists in a production build, so search does not work under `pnpm docs:dev`.

## Project layout

Code that runs in Node while the site is built is kept apart from code that runs in the browser:

- `plugins/` holds the build-time code: the Docusaurus plugins (`hook-data.ts`, `demo-source/`), the remark plugins, the sidebar generator and the typedoc options and plugins (`typedoc/`). Nothing in `src/` imports from it, and none of it is bundled for the browser.
- `src/components/` is grouped by where a component is used. `ui/` holds the shared building blocks: `Pill` (a small label), `Card` and `CardGrid`, `Section` (a landing page band), `MetaBar` (the row above a docs page title) and `CopyButton` (built on the library's own `useClipboard`); use them before writing a new box, label or copy button. `home/`, `hook-page/` (such as `HookMeta`, `HookSize` and `RelatedHooks`) and `api-page/` (`ApiMeta`, `ApiSignature` and `TableAnchor`) hold what belongs to one kind of page. `HookDemo` stays at the top, because every hook page imports it by that path. The theme wrappers in `src/theme/` only add these components to Docusaurus's own, with no styles of their own beyond a layout rule.
- `src/` holds the browser code: components, theme wrappers, styles and the demos in `hook-examples/`. `src/lib/` holds types and plain logic that both sides can import (the hook categories in `categories.mjs`, name and size helpers, the index sorting, and the few colours that cannot read the CSS tokens). `src/data/hook-data.ts` is the only place components read what the `hook-data` plugin publishes (each hook's description, category and gzipped size) and the typed front matter of the current page, so components do not cast `usePluginData` or `frontMatter` themselves.
- `tests/` holds the unit tests for the build-time code (`pnpm test:docs`). Components are not rendered in tests; `pnpm docs:build` is their integration test.

### Styles

Components are styled with CSS Modules (`styles.module.css` next to the component, imported only by it), on top of Infima, and the global styles are in `src/css/`, listed in this order in `docusaurus.config.ts` because later files win ties:

- `tokens.css` holds every variable: Infima's own overrides, and the site's `--hookify-*` tokens (border and surface colours, the accent as a tinted fill and border, the small radius and the pill radius, three small text sizes, the signature colours, and the motion tokens). Use a token instead of repeating its value in a module.
- `base.css` (document defaults, headings, links and focus), `chrome.css` (navbar, sidebar, table of contents, footer and the page links), `content.css` (prose, tables, tabs, code blocks and cards), `layout.css` (the wide layout) and `search.css` (the search plugin's theme and the fixes for touch devices).

Motion is switched off in one place: under `prefers-reduced-motion`, `tokens.css` sets `--hookify-duration` to `0s` and `--hookify-lift` to `0px`, so a transition uses `var(--hookify-duration)` and a hover lift uses `var(--hookify-lift)`, and no component needs its own reduced-motion media query. Both light and dark colours go through the tokens, so a component should never hard-code a colour that only works in one mode.

A few colours cannot read the tokens, because they are used in TypeScript or inside the demo preview's iframe: the colours of keywords and names in code (also used by the code themes in `src/prism-themes.ts`) and the demo preview's palette. They are in `src/lib/palette.ts`, and `tests/lib/palette.spec.ts` fails if one drifts from `tokens.css`. In dark mode the preview's background, border and surface are deliberately lighter than the site's, because the demo sits on Sandpack's own `#151515` surface.

Docusaurus renders its own markup with generated class names such as `docItemCol_x7hL`, and a few rules in `layout.css`, `chrome.css`, `content.css` and `search.css` match them with `[class*="..."]` where the theme has no stable class. Check those after a Docusaurus upgrade.

## Build

```bash
pnpm docs:build
```

This builds the library, generates the hook sizes, and writes the static site into `docs-site/build`, which can be served with `pnpm docs:serve` or any static hosting.

## Tests

`pnpm test:docs` runs the unit tests of the build-time code and the plain logic in `src/lib` (add `--run` outside watch mode), and `pnpm coverage:docs` runs them with the same per-file thresholds as the library (lines, statements and functions 95%, branches 90%) on `plugins/` and `src/lib/`. Two things are left out of the coverage on purpose: the typedoc options object, which has nothing to run, and the typedoc theme class in `plugins/typedoc/signature-theme.mjs`, which only runs inside a typedoc render and is covered by `pnpm docs:build`. The unit-testable part of that theme, the type tokenizer, is in `plugins/typedoc/type-tokens.mjs` and is covered. The library's TSDoc lint rules apply to `plugins/`, `src/lib` and `src/data`, but not to components.

## Deployment

Deployment is automatic. [`.github/workflows/docs-deploy.yml`](../.github/workflows/docs-deploy.yml) publishes two channels to one GitHub Pages site:

| Channel | URL                                                | Built from                    | Demos run                              |
| ------- | -------------------------------------------------- | ----------------------------- | -------------------------------------- |
| Stable  | https://altalyst-solutions.github.io/hookify/      | The latest GitHub release tag | That exact version from npm            |
| Next    | https://altalyst-solutions.github.io/hookify/next/ | `main`                        | The library built from the same commit |

Next shows an "unreleased" banner and is hidden from search engines. Both channels have a version menu that links to the other one.

- **Push to `main`** (changes under `src/` or `docs-site/`): rebuilds next. Stable is reused as built.
- **Release:** after Changesets publishes to npm, `ci.yml` calls the docs workflow, which builds stable from the new tag and attaches it to the GitHub release as `docs-stable.tar.gz`. Later deploys download that file instead of rebuilding stable.
- **Manual:** run the "Deploy Docs" workflow from the Actions tab. Tick "Rebuild the stable docs" to rebuild stable from its tag instead of reusing the attached build.

GitHub Pages replaces the whole site on every deploy, which is why each deploy uploads both channels.

To build a channel locally the way CI does, set `DOCS_CHANNEL` (`stable` or `next`) and `HOOKIFY_STABLE_VERSION` (the latest release, such as `0.12.0`). `pnpm docs:build` builds the library first, because the next channel's demos use `packages/hookify/dist/hookify.js`:

```bash
DOCS_CHANNEL=next HOOKIFY_STABLE_VERSION=0.12.0 pnpm docs:build
```

Without these variables the build is a stable build whose demos use the `latest` npm release, as in local development.
