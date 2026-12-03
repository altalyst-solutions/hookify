// The same check from a CommonJS config file, which `require`s the plugin.
const assert = require("node:assert/strict");

const { ESLint } = require("eslint");

const lint = async (fix) => {
  const eslint = new ESLint({ cwd: __dirname, fix });
  const [result] = await eslint.lintFiles(["src/Panel.tsx"]);
  return result;
};

(async () => {
  const { messages } = await lint(false);
  assert.deepEqual(messages.map((message) => message.ruleId).sort(), [
    "hookify/no-deprecated-hooks",
    "hookify/prefer-hookify",
    "react-hooks/exhaustive-deps",
  ]);

  const { output } = await lint(true);
  assert.match(
    output,
    /import \{ useDebouncedCallback, useEffectAfterMount \}/
  );
  assert.match(output, /return useDebouncedCallback\(onSearch, 100\);/);

  console.log("CommonJS config: the plugin reports and fixes as expected");
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
