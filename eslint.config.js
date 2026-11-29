import js from "@eslint/js";
import boundaries from "eslint-plugin-boundaries";
import tseslint from "typescript-eslint";

const FORBIDDEN_IN_DOMAIN = [
  "zod",
  "react",
  "react-dom",
  "next",
  "next/*",
  "drizzle-orm",
  "drizzle-orm/*",
];

export default tseslint.config(
  {
    ignores: [
      "**/node_modules/**",
      "**/dist/**",
      "**/.next/**",
      "**/.turbo/**",
      "docs/**",
      "brainstorming/**",
      // Merid: copied shadcn/ReUI components (ADR-0004), kept close to upstream so they can be re-synced.
      "apps/web/components/reui/**",
      "apps/web/components/ui/**",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommendedTypeChecked,
  ...tseslint.configs.stylisticTypeChecked,
  {
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      "@typescript-eslint/consistent-type-definitions": "off",
      "@typescript-eslint/array-type": ["error", { default: "array", readonly: "generic" }],
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/ban-ts-comment": [
        "error",
        { "ts-ignore": true, "ts-expect-error": "allow-with-description" },
      ],
      "@typescript-eslint/no-non-null-assertion": "error",
      "@typescript-eslint/consistent-type-imports": "error",
      "@typescript-eslint/no-floating-promises": "error",
      "no-restricted-syntax": [
        "error",
        {
          selector: "TSEnumDeclaration",
          message: "Use a string union with `as const` instead of an enum.",
        },
      ],
      "no-empty": ["error", { allowEmptyCatch: false }],
      "no-restricted-exports": ["error", { restrictDefaultExports: { direct: true } }],
    },
  },
  {
    plugins: { boundaries },
    settings: {
      "import/resolver": {
        typescript: {
          noWarnOnMultipleProjects: true,
          project: ["packages/*/tsconfig.json", "apps/*/tsconfig.json"],
        },
      },
      "boundaries/elements": [
        { type: "domain", pattern: "packages/domain" },
        { type: "application", pattern: "packages/application" },
        { type: "infrastructure", pattern: "packages/infrastructure" },
        { type: "apps", pattern: "apps/*" },
      ],
    },
    rules: {
      "boundaries/dependencies": [
        "error",
        {
          default: "disallow",
          policies: [
            {
              from: { element: { type: "domain" } },
              allow: { to: { element: { type: "domain" } } },
            },
            {
              from: { element: { type: "application" } },
              allow: { to: { element: { types: ["application", "domain"] } } },
            },
            {
              from: { element: { type: "infrastructure" } },
              allow: { to: { element: { types: ["infrastructure", "application", "domain"] } } },
            },
            {
              from: { element: { type: "apps" } },
              allow: {
                to: { element: { types: ["apps", "infrastructure", "application", "domain"] } },
              },
            },
          ],
        },
      ],
    },
  },
  {
    files: ["packages/domain/**/*.ts", "packages/application/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        { patterns: [...FORBIDDEN_IN_DOMAIN, "@merid/infrastructure", "@merid/infrastructure/*"] },
      ],
    },
  },
  {
    files: ["**/*.test.ts", "**/testing/**/*.ts"],
    rules: {
      "@typescript-eslint/require-await": "off",
      "@typescript-eslint/no-empty-function": "off",
    },
  },
  { files: ["**/*.js", "**/*.mjs"], ...tseslint.configs.disableTypeChecked },
  {
    files: ["apps/web/scripts/*.mjs"],
    languageOptions: { globals: { process: "readonly", console: "readonly" } },
  },
  {
    files: [
      "eslint.config.js",
      "commitlint.config.js",
      "**/drizzle.config.ts",
      "apps/web/next.config.ts",
      "apps/web/postcss.config.mjs",
      "apps/web/proxy.ts",
      "apps/web/i18n/request.ts",
      "apps/web/app/**/{page,layout}.tsx",
    ],
    rules: { "no-restricted-exports": "off" },
  },
);
