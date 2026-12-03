// Lints a sample project with the plugin the way a consumer would, through the
// packed tarball: the strict config from an ES module config file.
import assert from "node:assert/strict";

import { ESLint } from "eslint";

const lint = async (fix) => {
  const eslint = new ESLint({ cwd: import.meta.dirname, fix });
  const [result] = await eslint.lintFiles(["src/Panel.tsx"]);
  return result;
};

const { messages } = await lint(false);
assert.deepEqual(messages.map((message) => message.ruleId).sort(), [
  "hookify/no-deprecated-hooks",
  "hookify/prefer-hookify",
  "react-hooks/exhaustive-deps",
]);

const { output } = await lint(true);
assert.match(output, /import \{ useDebouncedCallback, useEffectAfterMount \}/);
assert.match(output, /return useDebouncedCallback\(onSearch, 100\);/);

console.log("ESM config: the plugin reports and fixes as expected");
