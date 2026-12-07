import Link from "@docusaurus/Link";
import Heading from "@theme/Heading";
import clsx from "clsx";
import type { ReactNode } from "react";
import styles from "./styles.module.css";

type FeatureItem = {
  title: string;
  emoji: string;
  description: ReactNode;
};

const FeatureList: FeatureItem[] = [
  {
    title: "Type-safe & tree-shakeable",
    emoji: "🧩",
    description: (
      <>
        Every hook is written in TypeScript with full type inference. Import
        only what you use — no runtime dependencies beyond React.
      </>
    ),
  },
  {
    title: "Live, editable examples",
    emoji: "⚡",
    description: (
      <>
        Every hook page ships with a runnable, editable demo so you can see
        exactly how it behaves before adding it to your app.
      </>
    ),
  },
  {
    title: "Documented from source",
    emoji: "📖",
    description: (
      <>
        The API reference is generated straight from the library&apos;s
        TypeScript source, so the docs never drift from the code.
      </>
    ),
  },
];

type ToolItem = {
  title: string;
  emoji: string;
  to: string;
  description: ReactNode;
};

/** The pages that go beyond the hooks themselves, each linked from a card. */
const ToolList: ToolItem[] = [
  {
    title: "Test with fakes",
    emoji: "🧪",
    to: "/testing",
    description: (
      <>
        Fakes for IntersectionObserver, matchMedia, storage, the clipboard and
        more, so components that use Hookify can be tested in jsdom.
      </>
    ),
  },
  {
    title: "Lint with ESLint",
    emoji: "🔍",
    to: "/eslint-plugin",
    description: (
      <>
        Find and fix deprecated hooks, check effect dependencies, and get
        suggestions where a hook could replace hand-written code.
      </>
    ),
  },
  {
    title: "Build with AI agents",
    emoji: "🤖",
    to: "/ai-agents",
    description: (
      <>
        An MCP server gives Claude Code, Cursor and VS Code accurate,
        version-matched docs, and finds code a hook could replace.
      </>
    ),
  },
];

function Tool({ title, emoji, to, description }: ToolItem) {
  return (
    <div className={clsx("col col--4")}>
      <Link className={styles.toolCard} to={to}>
        <span className={styles.toolEmoji} role="img" aria-hidden="true">
          {emoji}
        </span>
        <Heading as="h3">{title}</Heading>
        <p>{description}</p>
      </Link>
    </div>
  );
}

function Feature({ title, emoji, description }: FeatureItem) {
  return (
    <div className={clsx("col col--4")}>
      <div className="text--center">
        <span className={styles.featureEmoji} role="img" aria-hidden="true">
          {emoji}
        </span>
      </div>
      <div className="text--center padding-horiz--md">
        <Heading as="h3">{title}</Heading>
        <p>{description}</p>
      </div>
    </div>
  );
}

export default function HomepageFeatures(): ReactNode {
  return (
    <>
      <section className={styles.features}>
        <div className="container">
          <div className="row">
            {FeatureList.map((props, idx) => (
              <Feature key={idx} {...props} />
            ))}
          </div>
        </div>
      </section>
      <section className={styles.tools}>
        <div className="container">
          <Heading as="h2" className="text--center margin-bottom--lg">
            Beyond the hooks
          </Heading>
          <div className="row">
            {ToolList.map((props) => (
              <Tool key={props.to} {...props} />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
