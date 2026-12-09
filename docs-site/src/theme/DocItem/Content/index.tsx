import type ContentType from "@theme/DocItem/Content";
import Content from "@theme-original/DocItem/Content";
import type { ComponentProps, ReactNode } from "react";

import { HookMeta } from "@site/src/components/HookMeta";

/**
 * Wraps the docs page content to show a hook's category, size and links above
 * its title. Pages outside `/hooks` are unchanged.
 *
 * @param props - The props of the original component.
 * @returns The original content, preceded by the header row on hook pages.
 */
export default function ContentWrapper(
  props: ComponentProps<typeof ContentType>
): ReactNode {
  return (
    <>
      <HookMeta />
      <Content {...props} />
    </>
  );
}
