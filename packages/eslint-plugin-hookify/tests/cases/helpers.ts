/**
 * Builds the error the rule reports when it suggests a hook. The message ends
 * with the hook's docs page, which names the hook without repeating the
 * reason's text.
 *
 * @param slug - The hook's docs page, such as `use-event-listener`.
 * @param line - The line the report starts on, to check where it points.
 * @returns A RuleTester error.
 */
export const suggests = (slug: string, line?: number) => ({
  message: new RegExp(`/hooks/${slug}\\.$`),
  ...(line === undefined ? {} : { line }),
});
