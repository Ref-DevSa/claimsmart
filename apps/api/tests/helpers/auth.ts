import { SignJWT } from "jose";
import { loadConfig } from "../../src/config";
import { MOCK_AUDIENCE, MOCK_ISSUER } from "../../src/services/auth/mockVerifier";

// Test-only signing key. Never used outside tests.
export const TEST_SIGNING_KEY = "test-only-signing-key-that-is-long-enough-123";

export const testConfig = loadConfig({
  NODE_ENV: "test",
  WEB_ORIGIN: "http://localhost:5173",
  MONGODB_URI: "mongodb://127.0.0.1:27017/claimsmart-test",
  AUTH_MODE: "mock",
  MOCK_AUTH_SIGNING_KEY: TEST_SIGNING_KEY,
});

export interface TokenOptions {
  oid?: string;
  roles?: string[];
  name?: string;
  email?: string;
  issuer?: string;
  audience?: string;
  key?: string;
  expiresIn?: string | number;
  issuedAt?: number;
}

/** Signs a token the way the mock sign-in does, with anything overridable for bad-token tests. */
export async function makeToken(options: TokenOptions = {}): Promise<string> {
  const payload: Record<string, unknown> = {
    oid: options.oid ?? "mock-test-policyholder",
    roles: options.roles ?? ["Policyholder"],
    name: options.name ?? "Test Policyholder",
    email: options.email ?? "test.policyholder@example.com",
  };
  const jwt = new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setIssuer(options.issuer ?? MOCK_ISSUER)
    .setAudience(options.audience ?? MOCK_AUDIENCE)
    .setSubject(String(payload.oid))
    .setIssuedAt(options.issuedAt)
    .setExpirationTime(options.expiresIn ?? "1h");
  return jwt.sign(new TextEncoder().encode(options.key ?? TEST_SIGNING_KEY));
}

export const bearer = (token: string) => `Bearer ${token}`;
