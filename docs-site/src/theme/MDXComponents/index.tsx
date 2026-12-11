import MDXComponents from "@theme-original/MDXComponents";

import { ApiSignature } from "@site/src/components/ApiSignature";
import { TableAnchor } from "@site/src/components/TableAnchor";

/** The default MDX components, plus the ones this site makes available. */
export default {
  ...MDXComponents,
  ApiSignature,
  TableAnchor,
};
