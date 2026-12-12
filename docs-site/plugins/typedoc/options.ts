import type TypedocPlugin from "docusaurus-plugin-typedoc";

/**
 * The options of `docusaurus-plugin-typedoc`, which generates the API
 * reference from the library's public API into `docs/api`. All paths are
 * relative to the site folder.
 */
export const typedocOptions: Parameters<typeof TypedocPlugin>[1] = {
  entryPoints: ["../packages/hookify/src/index.ts"],
  tsconfig: "../packages/hookify/tsconfig.app.json",
  compilerOptions: {
    types: ["node"],
  },
  out: "docs/api",
  readme: "none",
  sidebar: {
    autoConfiguration: true,
    pretty: true,
    typescript: false,
    deprecatedItemClassName: "typedoc-sidebar-item-deprecated",
  },
  excludeExternals: true,
  excludePrivate: true,
  excludeProtected: true,
  hidePageHeader: true,
  // Adds the kind, source link and deprecation text of each symbol to the front
  // matter of its page, for the API page header.
  plugin: [
    "./plugins/typedoc/api-meta.mjs",
    "./plugins/typedoc/signature-theme.mjs",
  ],
  // Draws signatures with links to the types they mention.
  theme: "hookify",
  useCodeBlocks: true,
  parametersFormat: "table",
  interfacePropertiesFormat: "table",
  classPropertiesFormat: "table",
  typeDeclarationFormat: "table",
  propertyMembersFormat: "table",
  tableColumnSettings: { hideSources: true, leftAlignHeaders: true },
  textContentMappings: { "title.memberPage": "{name}" },
  sourceLinkTemplate:
    "https://github.com/altalyst-solutions/hookify/blob/{gitRevision}/{path}#L{line}",
};
