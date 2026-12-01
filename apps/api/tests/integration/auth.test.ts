import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../../src/app";
import { loadConfig } from "../../src/config";
import { createLogger } from "../../src/logger";
import { User } from "../../src/models";
import { bearer, makeToken, testConfig } from "../helpers/auth";
import { useMemoryDb } from "../helpers/memoryDb";

useMemoryDb();

const logger = createLogger({ level: "silent" });
const app = () => createApp({ config: testConfig, logger });

// Every route that needs a signed-in user. Later milestones add theirs here.
const PROTECTED_ROUTES: Array<[string, string]> = [["get", "/api/me"]];

describe("T-SEC-1 every route except health needs a token", () => {
  it.each(PROTECTED_ROUTES)("%s %s without a token answers 401", async (method, path) => {
    const res = await request(app())[method as "get"](path);
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("UNAUTHENTICATED");
    expect(res.headers["www-authenticate"]).toMatch(/^Bearer/);
  });

  it("health still works without a token", async () => {
    expect((await request(app()).get("/api/health")).status).toBe(200);
  });
});

describe("T-SEC-2 bad tokens are refused with 401", () => {
  const cases: Array<[string, () => Promise<string>]> = [
    ["T-SEC-2a expired", () => makeToken({ expiresIn: Math.floor(Date.now() / 1000) - 600 })],
    ["T-SEC-2b signed with another key", () => makeToken({ key: "x".repeat(48) })],
    [
      "T-SEC-2c meant for another API (audience)",
      () => makeToken({ audience: "api://someone-else" }),
    ],
    ["T-SEC-2d from another issuer", () => makeToken({ issuer: "https://evil.example.com" })],
    ["not a token at all", async () => "not-a-jwt"],
    [
      "unsigned (alg none)",
      async () => {
        const header = Buffer.from(JSON.stringify({ alg: "none", typ: "JWT" })).toString(
          "base64url",
        );
        const body = Buffer.from(
          JSON.stringify({ oid: "x", roles: ["Assessor"], exp: 9999999999 }),
        ).toString("base64url");
        return `${header}.${body}.`;
      },
    ],
  ];

  it.each(cases)("%s", async (_name, token) => {
    const res = await request(app())
      .get("/api/me")
      .set("Authorization", bearer(await token()));
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe("UNAUTHENTICATED");
  });

  it("refuses a token sent without the word Bearer", async () => {
    const res = await request(app())
      .get("/api/me")
      .set("Authorization", await makeToken());
    expect(res.status).toBe(401);
  });
});

describe("T-SEC-3 a token needs exactly one ClaimSmart role (BR14)", () => {
  it.each([
    ["no roles", []],
    ["both roles", ["Policyholder", "Assessor"]],
    ["an unknown role only", ["Admin"]],
  ])("%s → 403", async (_name, roles) => {
    const token = await makeToken({ roles: roles as string[] });
    const res = await request(app()).get("/api/me").set("Authorization", bearer(token));
    expect(res.status).toBe(403);
    expect(res.body.error).toEqual({
      code: "FORBIDDEN",
      message: "You don't have access to this page.",
    });
  });
});

describe("T-AUTH-1 and T-AUTH-2 GET /api/me", () => {
  it("creates the user from the token on first sign-in and returns the profile", async () => {
    const token = await makeToken({
      oid: "mock-lerato",
      roles: ["Policyholder"],
      name: "Lerato Mokoena",
      email: "lerato.demo@example.com",
    });
    const res = await request(app()).get("/api/me").set("Authorization", bearer(token));
    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      id: expect.any(String),
      fullName: "Lerato Mokoena",
      email: "lerato.demo@example.com",
      role: "Policyholder",
    });
    const saved = await User.findOne({ entraObjectId: "mock-lerato" }).lean();
    expect(saved?.lastSignInAt).toBeInstanceOf(Date);
  });

  it("returns the same user on later calls instead of creating a new one", async () => {
    const token = await makeToken({ oid: "mock-johan", roles: ["Assessor"] });
    const first = await request(app()).get("/api/me").set("Authorization", bearer(token));
    const second = await request(app()).get("/api/me").set("Authorization", bearer(token));
    expect(second.body.id).toBe(first.body.id);
    expect(await User.countDocuments({ entraObjectId: "mock-johan" })).toBe(1);
  });

  it("creates only one user when the first requests arrive at the same moment", async () => {
    const token = await makeToken({ oid: "mock-racer" });
    await Promise.all(
      Array.from({ length: 5 }, () =>
        request(app()).get("/api/me").set("Authorization", bearer(token)),
      ),
    );
    expect(await User.countDocuments({ entraObjectId: "mock-racer" })).toBe(1);
  });

  it("follows a role change made in the sign-in service (the token is the source of truth)", async () => {
    await request(app())
      .get("/api/me")
      .set(
        "Authorization",
        bearer(await makeToken({ oid: "mock-mover", roles: ["Policyholder"] })),
      );
    const res = await request(app())
      .get("/api/me")
      .set("Authorization", bearer(await makeToken({ oid: "mock-mover", roles: ["Assessor"] })));
    expect(res.body.role).toBe("Assessor");
  });
});

describe("T-AUTH-3 /api/me only ever returns your own profile", () => {
  it("two people get their own profiles", async () => {
    const a = await makeToken({ oid: "mock-a", name: "Person A", email: "a@example.com" });
    const b = await makeToken({ oid: "mock-b", name: "Person B", email: "b@example.com" });
    const resA = await request(app()).get("/api/me").set("Authorization", bearer(a));
    const resB = await request(app()).get("/api/me").set("Authorization", bearer(b));
    expect(resA.body.fullName).toBe("Person A");
    expect(resB.body.fullName).toBe("Person B");
    expect(resA.body.id).not.toBe(resB.body.id);
  });

  it("ignores any user id in the query string", async () => {
    const a = await makeToken({ oid: "mock-a", name: "Person A", email: "a@example.com" });
    const b = await makeToken({ oid: "mock-b", name: "Person B", email: "b@example.com" });
    const resB = await request(app()).get("/api/me").set("Authorization", bearer(b));
    const res = await request(app())
      .get(`/api/me?id=${resB.body.id}&oid=mock-b`)
      .set("Authorization", bearer(a));
    expect(res.body.fullName).toBe("Person A");
  });
});

describe("T-AUTH-4 dev-only demo sign-in (POST /api/dev/token)", () => {
  it("gives a working token for a seeded demo user", async () => {
    const res = await request(app())
      .post("/api/dev/token")
      .send({ email: "lerato.demo@example.com" });
    expect(res.status).toBe(200);
    expect(res.body.user).toEqual({
      fullName: "Lerato Mokoena",
      email: "lerato.demo@example.com",
      role: "Policyholder",
    });
    const me = await request(app())
      .get("/api/me")
      .set("Authorization", bearer(res.body.accessToken));
    expect(me.body.fullName).toBe("Lerato Mokoena");
  });

  it("gives assessors an Assessor token", async () => {
    const res = await request(app())
      .post("/api/dev/token")
      .send({ email: "johan.assessor@example.com" });
    expect(res.body.user.role).toBe("Assessor");
  });

  it("refuses anyone who is not a seeded demo user", async () => {
    const res = await request(app()).post("/api/dev/token").send({ email: "hacker@example.com" });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_FAILED");
  });

  it("does not exist when AUTH_MODE is entra", async () => {
    const entraConfig = loadConfig({
      ...Object.fromEntries(Object.entries(testConfig).map(([k, v]) => [k, String(v)])),
      AUTH_MODE: "entra",
      ENTRA_TENANT_ID: "00000000-0000-0000-0000-000000000000",
      ENTRA_TENANT_SUBDOMAIN: "claimsmartdemo",
      ENTRA_API_CLIENT_ID: "11111111-1111-1111-1111-111111111111",
    });
    const res = await request(createApp({ config: entraConfig, logger }))
      .post("/api/dev/token")
      .send({ email: "lerato.demo@example.com" });
    expect(res.status).toBe(404);
  });
});

describe("T-SEC-14b rate limit is counted per signed-in user", () => {
  it("one user's requests don't use up another user's limit", async () => {
    const limited = createApp({
      config: testConfig,
      logger,
      userRateLimit: { windowMs: 60_000, limit: 2 },
    });
    const a = bearer(await makeToken({ oid: "mock-a", email: "a@example.com" }));
    const b = bearer(await makeToken({ oid: "mock-b", email: "b@example.com" }));
    expect((await request(limited).get("/api/me").set("Authorization", a)).status).toBe(200);
    expect((await request(limited).get("/api/me").set("Authorization", a)).status).toBe(200);
    expect((await request(limited).get("/api/me").set("Authorization", a)).status).toBe(429);
    expect((await request(limited).get("/api/me").set("Authorization", b)).status).toBe(200);
  });
});
