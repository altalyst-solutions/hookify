import { ApiSignature } from "@site/src/components/ApiSignature";
import { TableAnchor } from "@site/src/components/TableAnchor";
import MDXComponents from "@theme-original/MDXComponents";

/** The default MDX components, plus the ones this site makes available. */
export default {
  ...MDXComponents,
  ApiSignature,
  TableAnchor,
};
