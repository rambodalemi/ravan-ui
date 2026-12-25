import { defineConfig, globalIgnores } from "eslint/config";
import tseslint from "typescript-eslint";
import react from "eslint-plugin-react";
import reactHooks from "eslint-plugin-react-hooks";

export const baseConfig = defineConfig([
  globalIgnores(["dist/**", ".next/**", "node_modules/**"]),
  {
    files: ["**/*.{ts,tsx}"],
    extends: [
      tseslint.configs.recommended,
      react.configs.flat.recommended,
      react.configs.flat["jsx-runtime"],
      reactHooks.configs.flat.recommended,
    ],
    languageOptions: {
      ...react.configs.flat.recommended.languageOptions,
    },
    rules: {
      "@typescript-eslint/no-unused-vars": ["warn", { argsIgnorePattern: "^_" }],
      // TypeScript interfaces already validate props; react/prop-types is for plain-JS PropTypes.
      "react/prop-types": "off",
    },
    settings: {
      react: { version: "detect" },
    },
  },
]);

export default baseConfig;
