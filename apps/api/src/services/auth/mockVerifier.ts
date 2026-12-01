import { jwtVerify, SignJWT } from "jose";
import { InvalidTokenError, type TokenVerifier, type VerifiedIdentity } from "./tokenVerifier";

// Mock sign-in for local development and tests ONLY (config refuses it in
// production, T-SEC-12). Tokens look like Entra tokens (oid, roles, name, email)
// so the rest of the API works the same with either.
export const MOCK_ISSUER = "https://claimsmart.local/mock-issuer";
export const MOCK_AUDIENCE = "api://claimsmart-api";
const ALGORITHM = "HS256";

const keyBytes = (key: string) => new TextEncoder().encode(key);

export function createMockVerifier(signingKey: string): TokenVerifier {
  const key = keyBytes(signingKey);
  return {
    async verify(token) {
      try {
        const { payload } = await jwtVerify(token, key, {
          issuer: MOCK_ISSUER,
          audience: MOCK_AUDIENCE,
          // Only our one algorithm: blocks "alg: none" and algorithm-swap tricks.
          algorithms: [ALGORITHM],
          clockTolerance: 30,
        });
        const { oid, roles, name, email } = payload;
        if (typeof oid !== "string" || typeof name !== "string" || typeof email !== "string") {
          throw new InvalidTokenError("Token is missing oid, name or email");
        }
        return {
          oid,
          name,
          email,
          roles: Array.isArray(roles)
            ? roles.filter((r): r is string => typeof r === "string")
            : [],
        };
      } catch (error) {
        if (error instanceof InvalidTokenError) throw error;
        throw new InvalidTokenError("Token could not be verified");
      }
    },
  };
}

/** Signs a mock token. Used by the dev-only demo sign-in route. */
export async function signMockToken(
  identity: VerifiedIdentity,
  signingKey: string,
  expiresInSeconds = 3600,
): Promise<string> {
  return new SignJWT({ ...identity })
    .setProtectedHeader({ alg: ALGORITHM, typ: "JWT" })
    .setIssuer(MOCK_ISSUER)
    .setAudience(MOCK_AUDIENCE)
    .setSubject(identity.oid)
    .setIssuedAt()
    .setExpirationTime(`${expiresInSeconds}s`)
    .sign(keyBytes(signingKey));
}
