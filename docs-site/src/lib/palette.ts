/** The two colour modes of the site. */
export type ColorMode = "light" | "dark";

/**
 * The colours of keywords and names in a signature. The `--hookify-code-keyword`
 * and `--hookify-code-name` tokens in `src/css/tokens.css` and the code themes
 * in `src/prism-themes.ts` use the same two colours, and a test keeps them in
 * step, because CSS and TypeScript cannot share a value.
 */
export const SIGNATURE_COLORS: Record<
  ColorMode,
  {
    /** The colour of keywords, such as `function`. */
    keyword: string;
    /** The colour of names, such as the name of a hook. */
    name: string;
  }
> = {
  light: { keyword: "#cf222e", name: "#8250df" },
  dark: { keyword: "#ff6166", name: "#c472fb" },
};

/** The colours of the live demo preview in one colour mode. */
export interface SandboxPalette {
  /** The page background. It is the surface colour of the Sandpack theme. */
  background: string;
  /** The text colour. */
  text: string;
  /** Secondary text. */
  muted: string;
  /** Borders. */
  border: string;
  /** Buttons, code and other raised surfaces. */
  surface: string;
  /** The focus ring and hover border. */
  accent: string;
}

/**
 * The palette of the live demo preview in each colour mode. The preview is a
 * cross-origin iframe that the site's CSS cannot reach, so it cannot read the
 * tokens in `src/css/tokens.css` and keeps its own copy of the colours. The
 * text, muted text and accent match the site in both modes. In light mode the
 * background, border and surface match too. In dark mode they are deliberately
 * lighter than the site's near-black ones, because the demo sits on Sandpack's
 * own dark surface (`#151515`), where the site's borders would be invisible. A
 * test checks which values must match.
 */
export const SANDBOX_PALETTES: Record<ColorMode, SandboxPalette> = {
  light: {
    background: "#ffffff",
    text: "#171717",
    muted: "#666666",
    border: "#e5e5e5",
    surface: "#f4f4f5",
    accent: "#4f46e5",
  },
  dark: {
    background: "#151515",
    text: "#ededed",
    muted: "#a1a1a1",
    border: "#2e2e2e",
    surface: "#1f1f1f",
    accent: "#818cf8",
  },
};
