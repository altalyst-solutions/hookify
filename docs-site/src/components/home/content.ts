/** The command shown in the hero. */
export const INSTALL_COMMAND = "npm install @altalyst/hookify";

/** The sample shown next to the headline. */
export const HERO_SAMPLE = `import { useDebouncedValue, useToggleState } from "@altalyst/hookify";

export const Search = () => {
  const [query, setQuery] = useState("");
  const debouncedQuery = useDebouncedValue(query, 300);
  const [open, toggleOpen] = useToggleState(false);

  // Only fetches once the user pauses typing for 300 ms.
  const { data } = useSearch(debouncedQuery);

  return (
    <>
      <input value={query} onChange={(e) => setQuery(e.target.value)} />
      <button onClick={toggleOpen}>{open ? "Hide" : "Show"} results</button>
    </>
  );
};`;

/** A card of text, such as a feature or a page beyond the hooks. */
export interface CardContent {
  /** The heading of the card. */
  title: string;
  /** One or two sentences. */
  description: string;
}

/** A card that links to a page. */
export interface LinkCardContent extends CardContent {
  /** The path of the page. */
  to: string;
}

/** The pages beyond the hooks, each linked from a card. */
export const EXTRAS: LinkCardContent[] = [
  {
    title: "Test with fakes",
    to: "/testing",
    description:
      "Fakes for IntersectionObserver, matchMedia, storage, the clipboard and more, so components that use Hookify can be tested in jsdom.",
  },
  {
    title: "Lint with ESLint",
    to: "/eslint-plugin",
    description:
      "Find and fix deprecated hooks, check effect dependencies, and get suggestions where a hook could replace hand-written code.",
  },
  {
    title: "Build with AI agents",
    to: "/ai-agents",
    description:
      "An MCP server gives Claude Code, Cursor and VS Code accurate, version-matched docs, and finds code a hook could replace.",
  },
];

/** The qualities shown as a grid. */
export const FEATURES: CardContent[] = [
  {
    title: "Type-safe",
    description:
      "Written in TypeScript with full type inference, for React 18 and 19.",
  },
  {
    title: "Tree-shakeable",
    description:
      "Import only what you use. There are no runtime dependencies beyond React.",
  },
  {
    title: "SSR safe",
    description:
      "No browser APIs during render, and every hook cleans up after itself under StrictMode.",
  },
  {
    title: "Live examples",
    description:
      "Every hook page has a runnable, editable demo, so you see how it behaves before you add it.",
  },
  {
    title: "Documented from source",
    description:
      "The API reference is generated from the TypeScript source, so the docs never drift from the code.",
  },
  {
    title: "Built to be tested",
    description:
      "Test helpers fake the browser APIs jsdom lacks, shipped as a separate entry.",
  },
];
