import { ApiMeta } from "@site/src/components/api-page/ApiMeta";
import { HookMeta } from "@site/src/components/hook-page/HookMeta";
import { RelatedHooks } from "@site/src/components/hook-page/RelatedHooks";
import type ContentType from "@theme/DocItem/Content";
import Content from "@theme-original/DocItem/Content";
import type { ComponentProps, ReactNode } from "react";

/**
 * Wraps the docs page content to show a hook's category, size and links above
 * its title and cards for the related hooks below it. On the generated API pages
 * it shows the kind of symbol, links and a deprecation banner. Other pages are
 * unchanged.
 *
 * @param props - The props of the original component.
 * @returns The original content, with the header row above and the related
 *   hooks below on hook pages.
 */
export default function ContentWrapper(
  props: ComponentProps<typeof ContentType>
): ReactNode {
  return (
    <>
      <HookMeta />
      <ApiMeta />
      <Content {...props} />
      <RelatedHooks />
    </>
  );
}
