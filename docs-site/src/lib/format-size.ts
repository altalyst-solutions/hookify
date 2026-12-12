/**
 * Formats a size in bytes.
 *
 * @param size - The size in bytes.
 * @returns The size such as `126 B` or `1.04 kB`.
 */
export const formatSize = (size: number): string =>
  size < 1000 ? `${size} B` : `${parseFloat((size / 1000).toFixed(2))} kB`;
