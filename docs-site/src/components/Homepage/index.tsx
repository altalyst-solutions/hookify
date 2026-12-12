import Link from "@docusaurus/Link";
import { usePluginData } from "@docusaurus/useGlobalData";
import { formatSize } from "@site/src/components/HookSize";
import type { CatalogHook } from "@site/src/lib/hook-data";
import CodeBlock from "@theme/CodeBlock";
import Heading from "@theme/Heading";
import { type ReactNode, useState } from "react";

import styles from "./styles.module.css";

/** The command shown in the hero. */
const INSTALL_COMMAND = "npm install @altalyst/hookify";

/** The sample shown next to the headline. */
const HERO_SAMPLE = `import { useDebouncedValue, useToggleState } from "@altalyst/hookify";

export const Search = () => {
  const [query, setQuery] = useState("");
  const debouncedQuery = useDebouncedValue(query, 300);
  const [open, toggleOpen] = useToggleState(false);

  // Only fetches once the user pauses typing for 300 ms.
  const { data } = useSearch(debouncedQuery);

  return (
    <>
      <input value={query} onChange={(e) => setQuery(e.target.value)} />
      <button onClick={toggleOpen}>{open ? "Hide" : "Show"} results</button>
    </>
  );
};`;

/** The pages beyond the hooks, each linked from a card. */
const EXTRAS = [
  {
    title: "Test with fakes",
    to: "/testing",
    description:
      "Fakes for IntersectionObserver, matchMedia, storage, the clipboard and more, so components that use Hookify can be tested in jsdom.",
  },
  {
    title: "Lint with ESLint",
    to: "/eslint-plugin",
    description:
      "Find and fix deprecated hooks, check effect dependencies, and get suggestions where a hook could replace hand-written code.",
  },
  {
    title: "Build with AI agents",
    to: "/ai-agents",
    description:
      "An MCP server gives Claude Code, Cursor and VS Code accurate, version-matched docs, and finds code a hook could replace.",
  },
];

/** The qualities shown as a grid. */
const FEATURES = [
  {
    title: "Type-safe",
    description:
      "Written in TypeScript with full type inference, for React 18 and 19.",
  },
  {
    title: "Tree-shakeable",
    description:
      "Import only what you use. There are no runtime dependencies beyond React.",
  },
  {
    title: "SSR safe",
    description:
      "No browser APIs during render, and every hook cleans up after itself under StrictMode.",
  },
  {
    title: "Live examples",
    description:
      "Every hook page has a runnable, editable demo, so you see how it behaves before you add it.",
  },
  {
    title: "Documented from source",
    description:
      "The API reference is generated from the TypeScript source, so the docs never drift from the code.",
  },
  {
    title: "Built to be tested",
    description:
      "Test helpers fake the browser APIs jsdom lacks, shipped as a separate entry.",
  },
];

/** The order and labels of the category tabs. */
const CATEGORIES: { id: string; label: string }[] = [
  { id: "state", label: "State" },
  { id: "timing", label: "Timing" },
  { id: "async", label: "Async" },
  { id: "dom", label: "DOM" },
  { id: "browser", label: "Browser" },
  { id: "lifecycle", label: "Lifecycle" },
  { id: "refs", label: "Refs" },
];

/**
 * The headline, the install command and a code sample.
 *
 * @returns The hero section.
 */
export const Hero = (): ReactNode => {
  const [copied, setCopied] = useState(false);

  const copy = (): void => {
    void navigator.clipboard?.writeText(INSTALL_COMMAND).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };

  return (
    <header className={styles.hero}>
      <div className={`container ${styles.heroInner}`}>
        <div className={styles.heroText}>
          <span className={styles.badge}>React 18 and 19</span>
          <Heading as="h1" className={styles.title}>
            React hooks that just work.
          </Heading>
          <p className={styles.subtitle}>
            A small, typed, SSR-safe collection of hooks with live examples,
            test helpers and an ESLint plugin.
          </p>
          <div className={styles.actions}>
            <Link
              className="button button--primary button--lg"
              to="/getting-started"
            >
              Get started
            </Link>
            <Link className="button button--secondary button--lg" to="/hooks">
              Browse hooks
            </Link>
          </div>
          <div className={styles.install}>
            <code>{INSTALL_COMMAND}</code>
            <button
              type="button"
              className={styles.copy}
              onClick={copy}
              aria-label="Copy the install command"
            >
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
        </div>
        <div className={styles.heroCode}>
          <CodeBlock language="tsx" title="Search.tsx">
            {HERO_SAMPLE}
          </CodeBlock>
        </div>
      </div>
    </header>
  );
};

/**
 * Numbers taken from the generated hook data: how many hooks there are and
 * how small the package is. Shows nothing when the sizes weren't generated.
 *
 * @returns The stats strip.
 */
export const Stats = (): ReactNode => {
  const catalog = usePluginData("hookify-hook-catalog") as
    { hooks: CatalogHook[] } | undefined;
  const sizes = usePluginData("hookify-hook-sizes") as
    { bundle?: number } | undefined;
  const count = catalog?.hooks.length ?? 0;

  if (count === 0) {
    return null;
  }

  const stats = [
    { value: String(count), label: "hooks" },
    ...(sizes?.bundle
      ? [{ value: formatSize(sizes.bundle), label: "gzipped, whole package" }]
      : []),
    { value: "0", label: "runtime dependencies" },
  ];

  return (
    <section className={styles.stats}>
      <div className={`container ${styles.statsInner}`}>
        {stats.map((stat) => (
          <div key={stat.label} className={styles.stat}>
            <span className={styles.statValue}>{stat.value}</span>
            <span className={styles.statLabel}>{stat.label}</span>
          </div>
        ))}
      </div>
    </section>
  );
};

/**
 * The qualities of the library as a grid of cards.
 *
 * @returns The features section.
 */
export const Features = (): ReactNode => (
  <section className={styles.section}>
    <div className="container">
      <Heading as="h2" className={styles.sectionTitle}>
        Built for production
      </Heading>
      <div className={styles.grid}>
        {FEATURES.map((feature) => (
          <div key={feature.title} className={styles.card}>
            <Heading as="h3">{feature.title}</Heading>
            <p>{feature.description}</p>
          </div>
        ))}
      </div>
    </div>
  </section>
);

/**
 * Hooks grouped by category, with a tab per category.
 *
 * @returns The category browser.
 */
export const CategoryBrowser = (): ReactNode => {
  const catalog = usePluginData("hookify-hook-catalog") as
    { hooks: CatalogHook[] } | undefined;
  const hooks = catalog?.hooks ?? [];
  const categories = CATEGORIES.filter(({ id }) =>
    hooks.some((hook) => hook.category === id)
  );
  const [active, setActive] = useState(categories[0]?.id);

  if (categories.length === 0) {
    return null;
  }

  const visible = hooks.filter((hook) => hook.category === active);

  return (
    <section className={styles.section}>
      <div className="container">
        <Heading as="h2" className={styles.sectionTitle}>
          Find the hook you need
        </Heading>
        <div className={styles.tabs} role="group" aria-label="Hook categories">
          {categories.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              aria-pressed={active === id}
              className={styles.tab}
              onClick={() => setActive(id)}
            >
              {label}
            </button>
          ))}
        </div>
        <div className={styles.grid}>
          {visible.map((hook) => (
            <Link
              key={hook.docId}
              className={styles.hookCard}
              to={`/${hook.docId}`}
            >
              <code>{hook.name}</code>
              <p>{hook.description}</p>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
};

/**
 * Cards for the pages beyond the hooks: testing, ESLint and AI agents.
 *
 * @returns The extras section.
 */
export const Extras = (): ReactNode => (
  <section className={styles.section}>
    <div className="container">
      <Heading as="h2" className={styles.sectionTitle}>
        Beyond the hooks
      </Heading>
      <div className={styles.grid}>
        {EXTRAS.map((extra) => (
          <Link key={extra.to} className={styles.hookCard} to={extra.to}>
            <Heading as="h3">{extra.title}</Heading>
            <p>{extra.description}</p>
          </Link>
        ))}
      </div>
    </div>
  </section>
);
