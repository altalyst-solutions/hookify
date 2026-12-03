import hookify from "@altalyst/eslint-plugin-hookify";
import tsParser from "@typescript-eslint/parser";
import reactHooks from "eslint-plugin-react-hooks";

export default [
  { files: ["**/*.tsx"], languageOptions: { parser: tsParser } },
  reactHooks.configs.flat.recommended,
  hookify.configs.strict,
];
