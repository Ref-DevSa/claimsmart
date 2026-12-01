import type { Role } from "@claimsmart/shared";

// Adds the signed-in user to Express requests, set by the authenticate middleware.
declare global {
  namespace Express {
    interface Request {
      user?: {
        /** Our database id for the user (string form of the ObjectId). */
        id: string;
        entraObjectId: string;
        role: Role;
        fullName: string;
        email: string;
      };
    }
  }
}

export {};
