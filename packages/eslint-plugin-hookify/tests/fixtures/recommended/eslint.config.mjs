import hookify from "@altalyst/eslint-plugin-hookify";
import reactHooks from "eslint-plugin-react-hooks";
import tsParser from "@typescript-eslint/parser";

// What a project using hookify would write: react-hooks' recommended rules,
// then hookify's.
export default [
  { files: ["**/*.tsx"], languageOptions: { parser: tsParser } },
  reactHooks.configs.flat.recommended,
  hookify.configs.recommended,
];
