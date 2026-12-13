import { EXTRAS } from "@site/src/components/home/content";
import { Card, CardGrid } from "@site/src/components/ui/Card";
import { Section } from "@site/src/components/ui/Section";
import Heading from "@theme/Heading";
import type { ReactNode } from "react";

/**
 * Cards for the pages beyond the hooks: testing, ESLint and AI agents.
 *
 * @returns The extras section.
 */
export const Extras = (): ReactNode => (
  <Section title="Beyond the hooks">
    <CardGrid>
      {EXTRAS.map((extra) => (
        <Card key={extra.to} to={extra.to} hover="lift-shadow">
          <Heading as="h3">{extra.title}</Heading>
          <p>{extra.description}</p>
        </Card>
      ))}
    </CardGrid>
  </Section>
);
