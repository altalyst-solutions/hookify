import fs from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { getEditorTheme } from "../../src/components/HookDemo/sandbox-theme";
import { SANDBOX_PALETTES, SIGNATURE_COLORS } from "../../src/lib/palette";
import { darkCodeTheme, lightCodeTheme } from "../../src/prism-themes";

const TOKENS = fs.readFileSync(
  path.resolve(__dirname, "../../src/css/tokens.css"),
  "utf8"
);

/**
 * Reads the declarations of the top-level `:root` block (light mode) or of the
 * `[data-theme="dark"]` block of `tokens.css`.
 *
 * @param mode - The colour mode.
 * @returns The text between the braces.
 */
const block = (mode: "light" | "dark"): string => {
  const open = mode === "light" ? "\n:root {" : '\n[data-theme="dark"] {';
  const start = TOKENS.indexOf(open);
  return TOKENS.slice(start, TOKENS.indexOf("\n}", start));
};

/**
 * Reads a token's value, in lower case so that `#FFF` and `#fff` match.
 *
 * @param mode - The colour mode.
 * @param name - The custom property, such as `--hookify-border`.
 * @returns The value.
 */
const token = (mode: "light" | "dark", name: string): string => {
  const match = new RegExp(`${name}:\\s*([^;]+);`).exec(block(mode));
  if (!match) {
    throw new Error(`${name} is not set in the ${mode} block of tokens.css`);
  }
  return match[1].trim().toLowerCase();
};

/**
 * Finds the colour a code theme gives to a token type.
 *
 * @param theme - The theme.
 * @param type - The token type, such as `keyword`.
 * @returns The colour.
 */
const colorOf = (
  theme: typeof lightCodeTheme,
  type: string
): string | undefined =>
  theme.styles.find((entry) => entry.types.includes(type))?.style.color;

describe.each(["light", "dark"] as const)("the %s colours", (mode) => {
  const theme = mode === "light" ? lightCodeTheme : darkCodeTheme;

  it("give signatures the same colours as the tokens and the code theme", () => {
    expect(token(mode, "--hookify-code-keyword")).toBe(
      SIGNATURE_COLORS[mode].keyword
    );
    expect(token(mode, "--hookify-code-name")).toBe(
      SIGNATURE_COLORS[mode].name
    );
    expect(colorOf(theme, "keyword")).toBe(SIGNATURE_COLORS[mode].keyword);
    expect(colorOf(theme, "function")).toBe(SIGNATURE_COLORS[mode].name);
  });

  it("give the demo preview the site's text, muted text and accent", () => {
    const palette = SANDBOX_PALETTES[mode];

    expect(palette.text).toBe(token(mode, "--ifm-font-color-base"));
    expect(palette.muted).toBe(token(mode, "--ifm-font-color-secondary"));
    expect(palette.accent).toBe(token(mode, "--ifm-color-primary"));
  });

  it("make the preview background the surface of the editor around it", () => {
    expect(getEditorTheme(mode).colors?.surface1).toBe(
      SANDBOX_PALETTES[mode].background
    );
  });
});

describe("the light demo preview", () => {
  it("also matches the site's background, border and surface", () => {
    const palette = SANDBOX_PALETTES.light;

    expect(palette.background).toBe(token("light", "--ifm-background-color"));
    expect(palette.border).toBe(token("light", "--hookify-border"));
    expect(palette.surface).toBe(token("light", "--hookify-surface-muted"));
  });
});
