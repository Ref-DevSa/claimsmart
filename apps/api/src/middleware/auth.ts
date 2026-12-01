import { Role } from "@claimsmart/shared";
import type { RequestHandler } from "express";
import { withCosmosRetry } from "../db/connection";
import { User } from "../models";
import { InvalidTokenError, type TokenVerifier } from "../services/auth";
import { HttpError, MESSAGES } from "./errorHandler";

const KNOWN_ROLES = Object.values(Role) as string[];
const DUPLICATE_KEY = 11000;

export const unauthenticated = () => new HttpError(401, "UNAUTHENTICATED", "Please sign in again.");
export const forbidden = () => new HttpError(403, "FORBIDDEN", MESSAGES.forbidden);

/**
 * Checks the "Authorization: Bearer <token>" header on every protected request
 * (plan P1 to P3), then loads the user (creating them on first sign-in, PRD 5)
 * and puts them on req.user. Nothing about the user is ever read from the URL
 * or body: only from the checked token.
 */
export function authenticate(verifier: TokenVerifier): RequestHandler {
  return async (req, res, next) => {
    const [scheme, token] = (req.headers.authorization ?? "").split(" ");
    if (scheme !== "Bearer" || !token) {
      res.set("WWW-Authenticate", 'Bearer realm="claimsmart"');
      return next(unauthenticated());
    }

    let identity;
    try {
      identity = await verifier.verify(token);
    } catch (error) {
      if (error instanceof InvalidTokenError) {
        res.set("WWW-Authenticate", 'Bearer realm="claimsmart", error="invalid_token"');
        return next(unauthenticated());
      }
      return next(error);
    }

    // BR14: exactly one ClaimSmart role. No role, both roles or an unknown role → 403.
    const roles = identity.roles.filter((r) => KNOWN_ROLES.includes(r));
    if (roles.length !== 1) return next(forbidden());
    const role = roles[0] as Role;

    const user = await findOrCreateUser(identity.oid, role, identity.name, identity.email);
    req.user = {
      id: user._id.toString(),
      entraObjectId: user.entraObjectId,
      role: user.role,
      fullName: user.fullName,
      email: user.email,
    };
    next();
  };
}

async function findOrCreateUser(oid: string, role: Role, fullName: string, email: string) {
  const existing = await withCosmosRetry(() => User.findOne({ entraObjectId: oid }).lean());
  if (existing) {
    // The sign-in service is the source of truth for roles.
    if (existing.role === role) return existing;
    return (await withCosmosRetry(() =>
      User.findOneAndUpdate(
        { _id: existing._id },
        { $set: { role } },
        { returnDocument: "after" },
      ).lean(),
    ))!;
  }
  try {
    return (await User.create({ entraObjectId: oid, role, fullName, email })).toObject();
  } catch (error) {
    // Two first requests at the same moment: the other one created the user.
    if ((error as { code?: number }).code !== DUPLICATE_KEY) throw error;
    return (await User.findOne({ entraObjectId: oid }).lean())!;
  }
}
