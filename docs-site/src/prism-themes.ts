import type { PrismTheme } from "prism-react-renderer";

import { SIGNATURE_COLORS } from "./lib/palette";

/** Light code theme, modelled on the GitHub light palette. */
export const lightCodeTheme: PrismTheme = {
  plain: { color: "#24292f", backgroundColor: "#fafafa" },
  styles: [
    {
      types: ["comment", "prolog", "doctype", "cdata"],
      style: { color: "#636c76", fontStyle: "italic" },
    },
    { types: ["punctuation", "operator"], style: { color: "#24292f" } },
    {
      types: ["keyword", "tag", "selector", "atrule"],
      style: { color: SIGNATURE_COLORS.light.keyword },
    },
    {
      types: ["string", "attr-value", "template-string", "char"],
      style: { color: "#0a3069" },
    },
    {
      types: ["number", "boolean", "constant", "symbol"],
      style: { color: "#0550ae" },
    },
    {
      types: ["function", "class-name", "builtin"],
      style: { color: SIGNATURE_COLORS.light.name },
    },
    { types: ["attr-name", "property"], style: { color: "#0550ae" } },
    { types: ["variable", "parameter"], style: { color: "#953800" } },
    { types: ["inserted"], style: { color: "#116329" } },
    { types: ["deleted"], style: { color: "#82071e" } },
  ],
};

/** Dark code theme, close to the Vercel dark palette. */
export const darkCodeTheme: PrismTheme = {
  plain: { color: "#ededed", backgroundColor: "#0a0a0a" },
  styles: [
    {
      types: ["comment", "prolog", "doctype", "cdata"],
      style: { color: "#a1a1a1", fontStyle: "italic" },
    },
    { types: ["punctuation", "operator"], style: { color: "#a1a1a1" } },
    {
      types: ["keyword", "tag", "selector", "atrule"],
      style: { color: SIGNATURE_COLORS.dark.keyword },
    },
    {
      types: ["string", "attr-value", "template-string", "char"],
      style: { color: "#62c073" },
    },
    {
      types: ["number", "boolean", "constant", "symbol"],
      style: { color: "#52a8ff" },
    },
    {
      types: ["function", "class-name", "builtin"],
      style: { color: SIGNATURE_COLORS.dark.name },
    },
    { types: ["attr-name", "property"], style: { color: "#52a8ff" } },
    { types: ["variable", "parameter"], style: { color: "#ff9b52" } },
    { types: ["inserted"], style: { color: "#62c073" } },
    { types: ["deleted"], style: { color: "#ff6166" } },
  ],
};
