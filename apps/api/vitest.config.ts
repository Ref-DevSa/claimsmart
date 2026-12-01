import { defineProject } from "vitest/config";

export default defineProject({
  test: {
    name: "api",
    environment: "node",
    include: ["tests/**/*.test.ts"],
    // The first run downloads a MongoDB binary for mongodb-memory-server.
    testTimeout: 120_000,
    hookTimeout: 120_000,
  },
});
