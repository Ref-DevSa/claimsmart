import { describe, expect, it } from "vitest";
import { ConfigError, loadConfig } from "../../src/config";

// A complete, valid local configuration. Values are harmless test values.
const valid = {
  NODE_ENV: "development",
  PORT: "3001",
  WEB_ORIGIN: "http://localhost:5173",
  MONGODB_URI: "mongodb://127.0.0.1:27017/claimsmart",
  AUTH_MODE: "mock",
  MOCK_AUTH_SIGNING_KEY: "test-only-signing-key-that-is-long-enough-123",
  STORAGE_MODE: "memory",
  EXTRACTION_MODE: "mock",
};

describe("config: settings are checked when the API starts", () => {
  it("reads a valid configuration and applies defaults", () => {
    const config = loadConfig(valid);
    expect(config.PORT).toBe(3001);
    expect(config.BLOB_CONTAINER).toBe("claim-documents");
    expect(config.AUTH_MODE).toBe("mock");
  });

  it("refuses to start without MONGODB_URI and names the missing setting", () => {
    const withoutDb: Record<string, string | undefined> = { ...valid, MONGODB_URI: undefined };
    expect(() => loadConfig(withoutDb)).toThrow(ConfigError);
    expect(() => loadConfig(withoutDb)).toThrow(/MONGODB_URI/);
  });

  it("lists every problem at once, not just the first", () => {
    try {
      loadConfig({ ...valid, PORT: "not-a-number", WEB_ORIGIN: "" });
      expect.fail("should have thrown");
    } catch (error) {
      expect((error as Error).message).toMatch(/PORT/);
      expect((error as Error).message).toMatch(/WEB_ORIGIN/);
    }
  });

  it("needs a long mock signing key when AUTH_MODE is mock", () => {
    expect(() => loadConfig({ ...valid, MOCK_AUTH_SIGNING_KEY: "short" })).toThrow(
      /MOCK_AUTH_SIGNING_KEY/,
    );
  });

  it("T-SEC-12 refuses AUTH_MODE=mock in production", () => {
    expect(() => loadConfig({ ...valid, NODE_ENV: "production" })).toThrow(
      /AUTH_MODE=mock is not allowed in production/,
    );
  });

  it("allows MONGODB_URI=memory for local development (in-memory demo database)", () => {
    expect(loadConfig({ ...valid, MONGODB_URI: "memory" }).MONGODB_URI).toBe("memory");
  });

  it("refuses MONGODB_URI=memory in production", () => {
    expect(() =>
      loadConfig({
        ...valid,
        NODE_ENV: "production",
        AUTH_MODE: "entra",
        MONGODB_URI: "memory",
        ENTRA_TENANT_ID: "t",
        ENTRA_TENANT_SUBDOMAIN: "s",
        ENTRA_API_CLIENT_ID: "c",
      }),
    ).toThrow(/MONGODB_URI=memory is not allowed in production/);
  });

  it("needs the Entra settings when AUTH_MODE is entra", () => {
    expect(() => loadConfig({ ...valid, AUTH_MODE: "entra" })).toThrow(/ENTRA_TENANT_ID/);
  });

  it("never includes setting values in the error message", () => {
    const secretUri = "mongodb://127.0.0.1:27017/claimsmart-secret-value";
    try {
      loadConfig({ ...valid, MONGODB_URI: secretUri, PORT: "oops" });
      expect.fail("should have thrown");
    } catch (error) {
      expect((error as Error).message).not.toContain(secretUri);
    }
  });
});
