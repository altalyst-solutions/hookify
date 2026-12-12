import Link from "@docusaurus/Link";
import { translate } from "@docusaurus/Translate";
import Button from "@theme/CodeBlock/Buttons/Button";
import IconCopy from "@theme/Icon/Copy";
import IconSuccess from "@theme/Icon/Success";
import { type ReactNode, useEffect, useRef, useState } from "react";

import styles from "./styles.module.css";

/** A piece of a signature: plain text, or text that links to an API page. */
type Token = string | { t: string; h: string };

/** What the typedoc theme passes to {@link ApiSignature}. */
interface SignatureData {
  /** How the signature is written: a function, a constant or a type alias. */
  kind: "signature" | "declaration" | "type";
  /** Keywords and modifiers before the name, such as `function` or `readonly`. */
  prefix?: string;
  /** The name of the symbol, such as `useCooldown`. */
  name: string;
  /** One list of tokens per type parameter, such as `T extends string`. */
  typeParameters: Token[][];
  /** One list of tokens per parameter, such as `options?: Options`. */
  parameters?: Token[][];
  /** The return type of a function. */
  returns?: Token[];
  /** The type of a constant or the aliased type of a type alias. */
  type?: Token[];
  /** The value a constant is set to, when it is a plain reference. */
  value?: string;
}

/** How long, in milliseconds, the button shows that the text was copied. */
const COPIED_DURATION = 1000;

/**
 * A button that copies the text of a signature, written like the copy button of
 * the other code blocks. It copies what is shown, read from the rendered
 * element, so the clipboard cannot differ from the screen.
 *
 * @param props - The element that holds the signature text.
 * @returns The button.
 */
const CopyButton = ({
  target,
}: {
  /** A ref to the element whose text is copied. */
  target: React.RefObject<HTMLElement | null>;
}): ReactNode => {
  const [copied, setCopied] = useState(false);
  const timeout = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timeout.current), []);

  const copy = async (): Promise<void> => {
    // The clipboard API only exists in secure contexts. The docs are served over
    // HTTPS (and from localhost in development), so there is no fallback; where
    // it is missing nothing is copied and "Copied" is not shown.
    if (!navigator.clipboard) {
      return;
    }
    await navigator.clipboard.writeText(target.current?.textContent ?? "");
    setCopied(true);
    window.clearTimeout(timeout.current);
    timeout.current = window.setTimeout(
      () => setCopied(false),
      COPIED_DURATION
    );
  };

  return (
    <Button
      aria-label={
        copied
          ? translate({
              id: "theme.CodeBlock.copied",
              message: "Copied",
              description: "The copied button label on code blocks",
            })
          : translate({
              id: "theme.CodeBlock.copyButtonAriaLabel",
              message: "Copy code to clipboard",
              description: "The ARIA label for copy code blocks button",
            })
      }
      title={translate({
        id: "theme.CodeBlock.copy",
        message: "Copy",
        description: "The copy button label on code blocks",
      })}
      className={`${styles.copy} ${copied ? styles.copied : ""}`}
      onClick={() => void copy()}
    >
      <span className={styles.icons} aria-hidden="true">
        <IconCopy className={styles.icon} />
        <IconSuccess className={styles.successIcon} />
      </span>
    </Button>
  );
};

/** The longest line, in characters, before the parameters are broken up. */
const MAX_LINE_LENGTH = 80;

/**
 * Measures the text of some tokens.
 *
 * @param tokens - The tokens.
 * @returns The number of characters they take.
 */
const length = (tokens: Token[]): number =>
  tokens.reduce<number>(
    (total, token) =>
      total + (typeof token === "string" ? token : token.t).length,
    0
  );

/**
 * Draws a list of tokens, turning the ones with a link into links.
 *
 * @param props - The tokens.
 * @returns The tokens as inline content.
 */
const Tokens = ({ tokens }: { tokens: Token[] }): ReactNode =>
  tokens.map((token, index) =>
    typeof token === "string" ? (
      token
    ) : (
      <Link key={index} className={styles.link} to={token.h}>
        {token.t}
      </Link>
    )
  );

/**
 * Draws a list of lists of tokens with a separator between them.
 *
 * @param props - The lists and the separator.
 * @returns The lists as inline content.
 */
const List = ({
  items,
  separator = ", ",
}: {
  /** The lists of tokens. */
  items: Token[][];
  /** What goes between two lists. */
  separator?: string;
}): ReactNode =>
  items.map((tokens, index) => (
    <span key={index}>
      {index > 0 && separator}
      <Tokens tokens={tokens} />
    </span>
  ));

/**
 * The signature of a function, constant or type alias, written like the code
 * block it replaces but with the types that have an API page as links. Long
 * parameter lists go one per line.
 *
 * @param props - See {@link SignatureData}.
 * @returns The signature.
 */
export const ApiSignature = ({ data }: { data: SignatureData }): ReactNode => {
  const code = useRef<HTMLElement>(null);
  const typeParameters = data.typeParameters.length > 0 && (
    <>
      {"<"}
      <List items={data.typeParameters} />
      {">"}
    </>
  );
  const prefix = data.prefix ? (
    <>
      <span className={styles.keyword}>{data.prefix}</span>{" "}
    </>
  ) : null;
  const name = data.name ? (
    <span className={styles.name}>{data.name}</span>
  ) : null;

  let body: ReactNode;
  if (data.kind === "signature") {
    const parameters = data.parameters ?? [];
    // The length of the signature written on one line.
    const flat =
      (data.prefix ? data.prefix.length + 1 : 0) +
      data.name.length +
      data.typeParameters.reduce(
        (total, tokens) => total + length(tokens) + 2,
        2
      ) +
      parameters.reduce(
        (total, parameter) => total + length(parameter) + 2,
        2
      ) +
      length(data.returns ?? []) +
      3;
    const broken = parameters.length > 1 && flat > MAX_LINE_LENGTH;
    body = (
      <>
        {prefix}
        {name}
        {typeParameters}
        {"("}
        {broken ? (
          <>
            {"\n"}
            {parameters.map((parameter, index) => (
              <span key={index}>
                {"  "}
                <Tokens tokens={parameter} />
                {index < parameters.length - 1 ? ",\n" : "\n"}
              </span>
            ))}
          </>
        ) : (
          <List items={parameters} />
        )}
        {")"}
        {data.returns && data.returns.length > 0 && (
          <>
            {": "}
            <Tokens tokens={data.returns} />
          </>
        )}
        {";"}
      </>
    );
  } else {
    body = (
      <>
        {prefix}
        {name}
        {typeParameters}
        {data.kind === "type" ? " = " : ": "}
        <Tokens tokens={data.type ?? []} />
        {data.value && ` = ${data.value}`}
        {";"}
      </>
    );
  }

  return (
    <div className={styles.wrapper}>
      <pre className={styles.signature}>
        <code ref={code}>{body}</code>
      </pre>
      <CopyButton target={code} />
    </div>
  );
};
