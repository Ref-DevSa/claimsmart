import { Writable } from "node:stream";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../../src/app";
import { loadConfig } from "../../src/config";
import { createLogger } from "../../src/logger";

const config = loadConfig({
  NODE_ENV: "test",
  WEB_ORIGIN: "http://localhost:5173",
  MONGODB_URI: "mongodb://127.0.0.1:27017/claimsmart-test",
  AUTH_MODE: "mock",
  MOCK_AUTH_SIGNING_KEY: "test-only-signing-key-that-is-long-enough-123",
});

const silentLogger = createLogger({ level: "silent" });

describe("T-SETUP-9 health check", () => {
  it("GET /api/health answers 200 with only { status: 'ok' }", async () => {
    const res = await request(createApp({ config, logger: silentLogger })).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok" });
  });
});

describe("T-API-1 unknown routes", () => {
  it("answers 404 with a JSON error in the PRD wording", async () => {
    const res = await request(createApp({ config, logger: silentLogger })).get("/api/nope");
    expect(res.status).toBe(404);
    expect(res.headers["content-type"]).toMatch(/application\/json/);
    expect(res.body).toEqual({
      error: { code: "NOT_FOUND", message: "We couldn't find that page." },
    });
  });
});

describe("T-API-3 request bodies", () => {
  it("answers 400 with a JSON error for malformed JSON", async () => {
    const res = await request(createApp({ config, logger: silentLogger }))
      .post("/api/health")
      .set("Content-Type", "application/json")
      .send("{ not json");
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("INVALID_JSON");
  });

  it("answers 413 for a JSON body over 100 KB", async () => {
    const res = await request(createApp({ config, logger: silentLogger }))
      .post("/api/health")
      .set("Content-Type", "application/json")
      .send(JSON.stringify({ text: "x".repeat(110_000) }));
    expect(res.status).toBe(413);
    expect(res.body.error.code).toBe("PAYLOAD_TOO_LARGE");
  });
});

describe("T-SEC-13 security headers and CORS", () => {
  it("sends Helmet security headers and hides Express", async () => {
    const res = await request(createApp({ config, logger: silentLogger })).get("/api/health");
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.headers["content-security-policy"]).toBeDefined();
    expect(res.headers["strict-transport-security"]).toBeDefined();
    expect(res.headers["x-powered-by"]).toBeUndefined();
  });

  it("allows the ClaimSmart web app origin", async () => {
    const res = await request(createApp({ config, logger: silentLogger }))
      .get("/api/health")
      .set("Origin", "http://localhost:5173");
    expect(res.headers["access-control-allow-origin"]).toBe("http://localhost:5173");
  });

  it("does not allow any other origin", async () => {
    const res = await request(createApp({ config, logger: silentLogger }))
      .get("/api/health")
      .set("Origin", "https://evil.example.com");
    expect(res.headers["access-control-allow-origin"]).toBeUndefined();
  });
});

describe("T-SEC-14 rate limiting", () => {
  it("answers 429 once the limit is reached", async () => {
    const app = createApp({
      config,
      logger: silentLogger,
      rateLimit: { windowMs: 60_000, limit: 3 },
    });
    for (let i = 0; i < 3; i++) {
      expect((await request(app).get("/api/health")).status).toBe(200);
    }
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(429);
    expect(res.body.error.code).toBe("RATE_LIMITED");
  });
});

describe("T-SEC-15 logs never contain tokens or request bodies", () => {
  it("redacts the Authorization header and does not log bodies", async () => {
    const lines: string[] = [];
    const sink = new Writable({
      write(chunk, _encoding, done) {
        lines.push(chunk.toString());
        done();
      },
    });
    const logger = createLogger({ level: "info", destination: sink });
    const token = "Bearer eyJhbGciOiJIUzI1NiJ9.top-secret-token-value";
    await request(createApp({ config, logger }))
      .post("/api/health")
      .set("Authorization", token)
      .set("Cookie", "session=cookie-secret-value")
      .send({ supplier: "body-secret-value" });

    const output = lines.join("\n");
    expect(output.length).toBeGreaterThan(0); // the request was logged
    expect(output).not.toContain("top-secret-token-value");
    expect(output).not.toContain("cookie-secret-value");
    expect(output).not.toContain("body-secret-value");
  });
});
