import type { SandpackProviderProps } from "@codesandbox/sandpack-react";

/** The colour mode of the site, which the preview follows. */
export type SandboxMode = "light" | "dark";

/** A Sandpack theme, which may be partial: it is merged over the default. */
type EditorTheme = Exclude<SandpackProviderProps["theme"], string | undefined>;

/**
 * The colours of the code editor, tabs and buttons around a demo. They start
 * from Sandpack's own light and dark themes and change only what is below 4.5
 * to 1 contrast on its surface: the line numbers (`disabled`), the inactive
 * tabs and the icons (`clickable`), the active tab (`accent`), error messages
 * (`error`) and some syntax colours (the `tag` colour is also used by the
 * console). Sandpack picks
 * light or dark from `surface1`, so it is set here too, to the value of its own
 * theme. Defined once, because a new object on each render makes it restyle.
 */
const EDITOR_THEMES: Record<SandboxMode, EditorTheme> = {
  light: {
    colors: {
      surface1: "#ffffff",
      accent: "#3570dd",
      clickable: "#666666",
      disabled: "#6e6e6e",
      error: "#c62828",
    },
    syntax: {
      comment: { color: "#6b6b6b", fontStyle: "italic" },
      definition: "#566b00",
      tag: "#0b66d6",
    },
  },
  dark: {
    colors: {
      surface1: "#151515",
      disabled: "#8c8c8c",
    },
    syntax: {
      comment: { color: "#8c8c8c", fontStyle: "italic" },
      static: "#ec7a73",
    },
  },
};

/**
 * Gets the theme of the editor around a demo.
 *
 * @param mode - The colour mode of the site.
 * @returns The Sandpack theme to pass to the provider.
 */
export const getEditorTheme = (mode: SandboxMode): EditorTheme =>
  EDITOR_THEMES[mode];

/** The path of the hidden stylesheet that holds the sandbox theme. */
const THEME_PATH = "/hookify-theme.css";

/**
 * The entry file of the sandbox. It is the one the Sandpack `react-ts` template
 * ships, with one extra import: the theme comes before `./styles.css`, so a
 * demo's own stylesheet (which is shown to readers as a file of the demo) still
 * wins over the theme.
 */
const ENTRY = `import React, { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "${THEME_PATH}";
import "./styles.css";

import App from "./App";

const root = createRoot(document.getElementById("root"));
root.render(
  <StrictMode>
    <App />
  </StrictMode>
);
`;

/**
 * Stands in for the template's own `styles.css` (a different font and a smaller
 * heading) when a demo has none, so the theme is not overridden by it.
 */
const EMPTY_STYLES = "/* The sandbox theme is in hookify-theme.css. */\n";

/** The colours of one mode, matching the docs site and the Sandpack themes. */
interface Palette {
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

/** The palette of each mode. */
const PALETTES: Record<SandboxMode, Palette> = {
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

/**
 * Builds the stylesheet of the sandbox. It styles plain elements, because the
 * demos are written with plain elements, so every demo follows the site
 * without being changed. `color-scheme` makes the browser draw what the sheet
 * does not style (scrollbars, checkboxes, date pickers) in the same mode, and
 * system colours such as `GrayText` and `Canvas` follow it too.
 *
 * @param mode - The colour mode of the site.
 * @returns The CSS text.
 */
export const getSandboxThemeCss = (mode: SandboxMode): string => {
  const p = PALETTES[mode];

  return `:root {
  color-scheme: ${mode};
  --demo-border: ${p.border};
  --demo-surface: ${p.surface};
  --demo-accent: ${p.accent};
}

body {
  margin: 0;
  padding: 0 1rem 1rem;
  background: ${p.background};
  color: ${p.text};
  font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto,
    "Helvetica Neue", Arial, sans-serif;
  font-size: 14px;
  line-height: 1.5;
  text-rendering: optimizeLegibility;
  -webkit-font-smoothing: antialiased;
  -webkit-tap-highlight-color: transparent;
}

h1,
h2,
h3,
h4 {
  margin: 1rem 0 0.5rem;
  font-weight: 600;
  letter-spacing: -0.01em;
  line-height: 1.25;
}

h1 {
  font-size: 1.5rem;
}

h2 {
  font-size: 1.125rem;
}

h3 {
  font-size: 1rem;
}

p {
  margin: 0.5rem 0;
}

button,
input,
select,
textarea {
  /* An explicit colour, not "inherit": a demo can paint its own box with a
     different background, and the controls keep their own surface. */
  color: ${p.text};
  font: inherit;
}

button {
  padding: 0.3rem 0.75rem;
  border: 1px solid var(--demo-border);
  border-radius: 6px;
  background: var(--demo-surface);
  cursor: pointer;
  transition: border-color 0.15s ease;
}

button:hover:not(:disabled) {
  border-color: var(--demo-accent);
}

button:disabled {
  cursor: not-allowed;
  opacity: 0.5;
}

input,
select,
textarea {
  padding: 0.3rem 0.5rem;
  border: 1px solid var(--demo-border);
  border-radius: 6px;
  background: ${p.background};
}

input[type="checkbox"],
input[type="radio"] {
  padding: 0;
  accent-color: var(--demo-accent);
}

button:focus-visible,
input:focus-visible,
select:focus-visible,
textarea:focus-visible {
  outline: 2px solid var(--demo-accent);
  outline-offset: 1px;
}

code,
pre {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 0.85em;
}

code {
  padding: 0.1em 0.35em;
  border-radius: 4px;
  background: var(--demo-surface);
}

pre {
  padding: 0.75rem;
  overflow: auto;
  border-radius: 6px;
  background: var(--demo-surface);
}

pre code {
  padding: 0;
  background: none;
}

hr {
  border: 0;
  border-top: 1px solid var(--demo-border);
}

@media (prefers-reduced-motion: reduce) {
  button {
    transition: none;
  }
}
`;
};

/**
 * The hidden files that give a demo the sandbox theme.
 *
 * @param mode - The colour mode of the site.
 * @param hasOwnStyles - Whether the demo ships its own `/styles.css`, which is
 *   then left alone.
 * @returns Files to add to the sandbox, which are not shown as tabs.
 */
export const getSandboxThemeFiles = (
  mode: SandboxMode,
  hasOwnStyles: boolean
): Record<string, string> => ({
  "/index.tsx": ENTRY,
  [THEME_PATH]: getSandboxThemeCss(mode),
  ...(hasOwnStyles ? {} : { "/styles.css": EMPTY_STYLES }),
});
