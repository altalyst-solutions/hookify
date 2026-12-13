import { FEATURES } from "@site/src/components/home/content";
import { Card, CardGrid } from "@site/src/components/ui/Card";
import { Section } from "@site/src/components/ui/Section";
import Heading from "@theme/Heading";
import type { ReactNode } from "react";

/**
 * The qualities of the library as a grid of cards.
 *
 * @returns The features section.
 */
export const Features = (): ReactNode => (
  <Section title="Built for production">
    <CardGrid>
      {FEATURES.map((feature) => (
        <Card key={feature.title}>
          <Heading as="h3">{feature.title}</Heading>
          <p>{feature.description}</p>
        </Card>
      ))}
    </CardGrid>
  </Section>
);
