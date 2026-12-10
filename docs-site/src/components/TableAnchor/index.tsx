import useBrokenLinks from "@docusaurus/useBrokenLinks";
import { useAnchorTargetClassName } from "@docusaurus/theme-common";
import type { ReactNode } from "react";

/** Props for {@link TableAnchor}. */
interface TableAnchorProps {
  /** The id other pages link to, such as `property-record`. */
  id: string;
}

/**
 * An empty anchor that a link can jump to, such as the id of a row in an API
 * table. It registers the id with the broken link checker, which only knows
 * about headings by default, and adds the scroll offset that keeps the target
 * clear of the sticky navbar.
 *
 * @param props - See {@link TableAnchorProps}.
 * @returns The anchor element.
 */
export const TableAnchor = ({ id }: TableAnchorProps): ReactNode => {
  useBrokenLinks().collectAnchor(id);
  const className = useAnchorTargetClassName(id);
  return <a id={id} className={className} />;
};
