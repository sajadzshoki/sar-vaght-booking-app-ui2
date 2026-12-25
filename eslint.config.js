import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import tseslint from "typescript-eslint";

// Project rules from docs/rules.md, enforced where a simple pattern can catch them.
const uiRules = [
  {
    selector: "Literal[value=/[\\u0600-\\u06FF]/], JSXText[value=/[\\u0600-\\u06FF]/], TemplateElement[value.raw=/[\\u0600-\\u06FF]/]",
    message: "No Persian literals in components: use t() or the data JSON.",
  },
  {
    selector: "Literal[value=/(^|\\s|:)-?(ml|mr|pl|pr|left|right)-/], TemplateElement[value.raw=/(^|\\s|:)-?(ml|mr|pl|pr|left|right)-/]",
    message: "Use logical classes: ms- me- ps- pe- start- end-.",
  },
  {
    selector: "Literal[value=/[a-z]-\\[.+\\]/], TemplateElement[value.raw=/[a-z]-\\[.+\\]/]",
    message: "No arbitrary Tailwind values: add a token in src/styles/tokens.css.",
  },
  {
    selector: "Literal[value=/#[0-9a-fA-F]{3,8}\\b|rgba?\\(/]",
    message: "No raw colours outside src/styles/tokens.css.",
  },
  {
    selector:
      "Literal[value=/(^|\\s)(transition|transition-all|transition-colors|transition-shadow|animate-(spin|ping|pulse|bounce))(\\s|$)/], TemplateElement[value.raw=/(^|\\s)(transition|transition-all|transition-colors|transition-shadow|animate-(spin|ping|pulse|bounce))(\\s|$)/]",
    message: "Animate transform and opacity only: use transition-motion, pressable or a motion utility from tokens.css.",
  },
];

export default tseslint.config(
  { ignores: ["dist", "node_modules"] },
  {
    files: ["**/*.{ts,tsx}"],
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    languageOptions: { ecmaVersion: 2022, globals: globals.browser },
    plugins: { "react-hooks": reactHooks },
    rules: { ...reactHooks.configs.recommended.rules },
  },
  {
    files: ["src/App.tsx", "src/components/**/*.tsx", "src/screens/**/*.tsx"],
    rules: { "no-restricted-syntax": ["error", ...uiRules] },
  },
);
