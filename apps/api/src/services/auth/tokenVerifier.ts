// The one interface every sign-in method must meet. B3 builds the mock version
// (tokens signed by this API, for development and tests); B11 adds the Microsoft
// Entra External ID version. Routes never know which one is in use.

/** What we trust about a person after their token has been checked. */
export interface VerifiedIdentity {
  /** Unique, never-changing user id (`oid` claim in Entra tokens). */
  oid: string;
  /** App roles from the token; must contain exactly one ClaimSmart role (BR14). */
  roles: string[];
  name: string;
  email: string;
}

export interface TokenVerifier {
  /** Resolves with the identity, or rejects with InvalidTokenError. */
  verify(token: string): Promise<VerifiedIdentity>;
}

/** The token is missing, expired, forged, or meant for someone else. */
export class InvalidTokenError extends Error {
  override name = "InvalidTokenError";
}
