import { Pill } from "@site/src/components/ui/Pill";
import { useHookSizes } from "@site/src/data/hook-data";
import { formatSize } from "@site/src/lib/format-size";
import type { ReactNode } from "react";

/** Props for {@link HookSize}. */
interface HookSizeProps {
  /** The id of the hook's docs page, such as `hooks/use-toggle-state`. */
  docId: string | undefined;
  /**
   * How to show it: a `chip` above a page title, or a smaller `text` label
   * inside a card. Default is `chip`.
   */
  variant?: "chip" | "text";
}

/**
 * The gzipped size of a hook, such as "≈ 126 B gzipped".
 *
 * @param props - See {@link HookSizeProps}.
 * @returns The size, or nothing when it isn't known for this hook.
 */
export const HookSize = ({
  docId,
  variant = "chip",
}: HookSizeProps): ReactNode => {
  const sizes = useHookSizes();
  const size = docId ? sizes[docId] : undefined;

  if (size === undefined) {
    return null;
  }

  return (
    <Pill
      mono
      size={variant === "chip" ? "md" : "sm"}
      title="Gzipped size of what your bundle includes when you import only this hook, without React."
    >
      ≈ {formatSize(size)} gzipped
    </Pill>
  );
};
