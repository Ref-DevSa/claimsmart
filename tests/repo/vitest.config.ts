import { defineProject } from "vitest/config";

// Repository-level checks (tooling, env files, secret scan, line endings).
export default defineProject({
  test: { name: "repo", environment: "node", include: ["**/*.test.ts"], testTimeout: 60_000 },
});
