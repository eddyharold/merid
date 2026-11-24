const SCOPES = ["domain", "app", "infra", "web", "pipeline", "ui", "i18n", "db"];
const TYPES = ["feat", "fix", "refactor", "perf", "test", "docs", "chore", "ci", "data"];

export default {
  extends: ["@commitlint/config-conventional"],
  rules: {
    "type-enum": [2, "always", TYPES],
    "scope-enum": [2, "always", SCOPES],
  },
};
