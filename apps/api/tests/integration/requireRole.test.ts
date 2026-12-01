import express from "express";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createLogger } from "../../src/logger";
import { authenticate } from "../../src/middleware/auth";
import { errorHandler } from "../../src/middleware/errorHandler";
import { requireRole } from "../../src/middleware/requireRole";
import { createMockVerifier } from "../../src/services/auth/mockVerifier";
import { bearer, makeToken, TEST_SIGNING_KEY } from "../helpers/auth";
import { useMemoryDb } from "../helpers/memoryDb";

useMemoryDb();

// A small app with one route per role, like the real policyholder and assessor routes.
function testApp() {
  const app = express();
  const auth = authenticate(createMockVerifier(TEST_SIGNING_KEY));
  app.get("/policyholder-only", auth, requireRole("Policyholder"), (req, res) => {
    res.json({ role: req.user!.role });
  });
  app.get("/assessor-only", auth, requireRole("Assessor"), (req, res) => {
    res.json({ role: req.user!.role });
  });
  app.use(errorHandler(createLogger({ level: "silent" })));
  return app;
}

describe("T-SEC-4 roles are checked by the API (BR13, BR14)", () => {
  it("T-SEC-4a a Policyholder can use policyholder routes but not assessor routes", async () => {
    const token = bearer(await makeToken({ oid: "mock-ph", roles: ["Policyholder"] }));
    expect(
      (await request(testApp()).get("/policyholder-only").set("Authorization", token)).status,
    ).toBe(200);
    const res = await request(testApp()).get("/assessor-only").set("Authorization", token);
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("FORBIDDEN");
  });

  it("T-SEC-4b an Assessor can use assessor routes but not policyholder routes", async () => {
    const token = bearer(
      await makeToken({ oid: "mock-as", roles: ["Assessor"], email: "as@example.com" }),
    );
    expect(
      (await request(testApp()).get("/assessor-only").set("Authorization", token)).status,
    ).toBe(200);
    expect(
      (await request(testApp()).get("/policyholder-only").set("Authorization", token)).status,
    ).toBe(403);
  });
});
