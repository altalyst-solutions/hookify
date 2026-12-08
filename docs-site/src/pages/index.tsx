import useDocusaurusContext from "@docusaurus/useDocusaurusContext";
import Layout from "@theme/Layout";
import type { ReactNode } from "react";

import {
  CategoryBrowser,
  Extras,
  Features,
  Hero,
  Stats,
} from "@site/src/components/Homepage";

export default function Home(): ReactNode {
  const { siteConfig } = useDocusaurusContext();
  return (
    <Layout
      title={siteConfig.title}
      description="A collection of React hooks that just work, with live, editable examples and full API docs."
    >
      <Hero />
      <main>
        <Stats />
        <Features />
        <CategoryBrowser />
        <Extras />
      </main>
    </Layout>
  );
}
