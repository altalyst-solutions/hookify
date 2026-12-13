import useDocusaurusContext from "@docusaurus/useDocusaurusContext";
import { CategoryBrowser } from "@site/src/components/home/CategoryBrowser";
import { Extras } from "@site/src/components/home/Extras";
import { Features } from "@site/src/components/home/Features";
import { Hero } from "@site/src/components/home/Hero";
import { Stats } from "@site/src/components/home/Stats";
import Layout from "@theme/Layout";
import type { ReactNode } from "react";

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
