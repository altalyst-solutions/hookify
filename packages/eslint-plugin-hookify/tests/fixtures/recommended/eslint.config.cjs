// What a CommonJS project would write: `require` returns the plugin itself,
// with no `.default`.
const hookify = require("@altalyst/eslint-plugin-hookify");
const reactHooks = require("eslint-plugin-react-hooks");
const tsParser = require("@typescript-eslint/parser");

module.exports = [
  { files: ["**/*.tsx"], languageOptions: { parser: tsParser } },
  reactHooks.configs.flat.recommended,
  hookify.configs.recommended,
];
