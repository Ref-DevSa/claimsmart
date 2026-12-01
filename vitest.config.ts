import { defineConfig } from "vitest/config";

// One test run for the whole repository. Each workspace is a Vitest "project"
// so it can have its own environment (Node for the API, jsdom for the web app).
export default defineConfig({
  test: {
    projects: ["packages/shared", "apps/api", "apps/web", "tests/repo"],
    coverage: {
      provider: "v8",
      include: ["packages/shared/src/**", "apps/api/src/**", "apps/web/src/**"],
      exclude: ["**/*.d.ts", "apps/web/src/main.tsx"],
      // Plan Section 12.5: shared >= 95%, api >= 80%, web >= 70% of lines.
      thresholds: {
        "packages/shared/src/**": { lines: 95 },
        "apps/api/src/**": { lines: 80 },
        "apps/web/src/**": { lines: 70 },
      },
    },
  },
});
