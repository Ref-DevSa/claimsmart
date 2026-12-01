import { Router } from "express";
import { z } from "zod";
import { validate } from "../middleware/validate";
import { users as demoUsers } from "../seed/data";
import { signMockToken } from "../services/auth/mockVerifier";

// POST /api/dev/token: "sign in" as one of the fictional demo users, without a
// password. DEVELOPMENT ONLY: createApp mounts it only when AUTH_MODE=mock and
// NODE_ENV is not production (T-AUTH-4). In Azure, real sign-in replaces it (B11).
const EXPIRES_IN_SECONDS = 3600;
const demoEmails = demoUsers.map((u) => u.email) as [string, ...string[]];

export function devTokenRouter(signingKey: string) {
  const router = Router();
  router.post(
    "/token",
    validate({ body: z.strictObject({ email: z.enum(demoEmails) }) }),
    async (req, res) => {
      const demo = demoUsers.find((u) => u.email === req.body.email)!;
      const accessToken = await signMockToken(
        { oid: demo.entraObjectId, roles: [demo.role], name: demo.fullName, email: demo.email },
        signingKey,
        EXPIRES_IN_SECONDS,
      );
      res.json({
        accessToken,
        expiresIn: EXPIRES_IN_SECONDS,
        user: { fullName: demo.fullName, email: demo.email, role: demo.role },
      });
    },
  );
  return router;
}
