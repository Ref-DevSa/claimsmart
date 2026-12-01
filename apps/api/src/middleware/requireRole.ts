import type { Role } from "@claimsmart/shared";
import type { RequestHandler } from "express";
import { forbidden, unauthenticated } from "./auth";

/** Lets the request through only for the given role (plan P4). Use after authenticate. */
export function requireRole(role: Role): RequestHandler {
  return (req, _res, next) => {
    if (!req.user) return next(unauthenticated());
    if (req.user.role !== role) return next(forbidden());
    next();
  };
}
