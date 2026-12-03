// `require` returns the plugin itself, so there is no `.default`.
const hookify = require("@altalyst/eslint-plugin-hookify");
const tsParser = require("@typescript-eslint/parser");
const reactHooks = require("eslint-plugin-react-hooks");

module.exports = [
  { files: ["**/*.tsx"], languageOptions: { parser: tsParser } },
  reactHooks.configs.flat.recommended,
  hookify.configs.strict,
];
