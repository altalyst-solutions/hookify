// @ts-check

/**
 * One hook category.
 *
 * @typedef {object} Category
 * @property {string} id - The value of `category` in a hook page's front
 *   matter, such as `dom`.
 * @property {string} label - The name shown on the site, such as `DOM`.
 * @property {string} description - What belongs in the category.
 */

/**
 * The hook categories in the order the site shows them. The sidebar, the
 * homepage and `.github/scripts/check-hook-frontmatter.mjs` all read this
 * list, so a category is added in one place. It is a plain `.mjs` file so that
 * the check script can import it straight from Node without a warning, and so
 * the site's build code and browser code can share it.
 *
 * @type {readonly Category[]}
 */
export const CATEGORIES = [
  {
    id: "state",
    label: "State",
    description: "Local, controlled, toggled, persisted or historical state",
  },
  {
    id: "timing",
    label: "Timing",
    description:
      "Debouncing, throttling, timers, intervals, rate limits and clocks",
  },
  {
    id: "async",
    label: "Async",
    description: "Fetching data and running async work",
  },
  {
    id: "dom",
    label: "DOM",
    description: "Elements, events, sizes, visibility and scrolling",
  },
  {
    id: "browser",
    label: "Browser",
    description:
      "Browser features: clipboard, media queries, tabs, locks, page visibility",
  },
  {
    id: "lifecycle",
    label: "Lifecycle",
    description: "Mount state and effect timing",
  },
  {
    id: "refs",
    label: "Refs",
    description: "Stable callbacks and latest-value refs",
  },
];
