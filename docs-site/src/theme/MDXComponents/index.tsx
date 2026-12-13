import { ApiSignature } from "@site/src/components/api-page/ApiSignature";
import { TableAnchor } from "@site/src/components/api-page/TableAnchor";
import MDXComponents from "@theme-original/MDXComponents";

/** The default MDX components, plus the ones this site makes available. */
export default {
  ...MDXComponents,
  ApiSignature,
  TableAnchor,
};
