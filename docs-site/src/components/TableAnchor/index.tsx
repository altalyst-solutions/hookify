import { useAnchorTargetClassName } from "@docusaurus/theme-common";
import useBrokenLinks from "@docusaurus/useBrokenLinks";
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
  // eslint-disable-next-line jsx-a11y/anchor-has-content, jsx-a11y/anchor-is-valid -- an empty anchor is the link target itself, not a link
  return <a id={id} className={className} />;
};
