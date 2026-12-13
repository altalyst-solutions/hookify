import { Card } from "@site/src/components/ui/Card";
import type { HookEntry } from "@site/src/lib/hook-data";
import type { ReactNode } from "react";

/** Props for {@link HookCard}. */
interface HookCardProps {
  /** The hook to show. */
  hook: HookEntry;
  /**
   * Whether to use the smaller card for a row of related hooks, rather than the
   * one for a page section, which also gets a shadow on hover. Default is
   * `false`.
   */
  compact?: boolean;
}

/**
 * A card that links to a hook's docs page and shows its name and description.
 *
 * @param props - See {@link HookCardProps}.
 * @returns The card.
 */
export const HookCard = ({
  hook,
  compact = false,
}: HookCardProps): ReactNode => (
  <Card
    to={`/${hook.docId}`}
    size={compact ? "sm" : "md"}
    hover={compact ? "lift" : "lift-shadow"}
  >
    <code>{hook.name}</code>
    <p>{hook.description}</p>
  </Card>
);
