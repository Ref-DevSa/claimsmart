import {
  createClaimSchema,
  replySchema,
  Role,
  submitClaimSchema,
  updateClaimSchema,
  withdrawClaimSchema,
} from "@claimsmart/shared";
import { Router, type Request } from "express";
import { requireRole } from "../middleware/requireRole";
import { validate } from "../middleware/validate";
import * as claims from "../services/claims/claimService";

// /api/claims (plan 10.1). Thin routes: check the role and the request shape,
// call the service, send the answer. Sign-in is checked before this router.
export const claimsRouter = Router();
const policyholder = requireRole(Role.Policyholder);
const actor = (req: Request) => ({ id: req.user!.id, role: req.user!.role });
const id = (req: Request) => String(req.params.id);

claimsRouter.get("/", policyholder, async (req, res) => {
  res.json(await claims.listClaims(actor(req)));
});

claimsRouter.post("/", policyholder, validate({ body: createClaimSchema }), async (req, res) => {
  res.status(201).json(await claims.createDraft(actor(req), req.body));
});

// Policyholders see their own claims; assessors see any submitted claim.
claimsRouter.get("/:id", async (req, res) => {
  res.json(await claims.getClaim(actor(req), id(req)));
});

claimsRouter.patch(
  "/:id",
  policyholder,
  validate({ body: updateClaimSchema }),
  async (req, res) => {
    res.json(await claims.updateDraft(actor(req), id(req), req.body));
  },
);

claimsRouter.delete("/:id", policyholder, async (req, res) => {
  await claims.deleteDraft(actor(req), id(req));
  res.status(204).end();
});

claimsRouter.post(
  "/:id/submit",
  policyholder,
  validate({ body: submitClaimSchema }),
  async (req, res) => {
    res.json(await claims.submitClaim(actor(req), id(req)));
  },
);

claimsRouter.post(
  "/:id/withdraw",
  policyholder,
  validate({ body: withdrawClaimSchema }),
  async (req, res) => {
    res.json(await claims.withdrawClaim(actor(req), id(req), req.body.comment));
  },
);

claimsRouter.post(
  "/:id/replies",
  policyholder,
  validate({ body: replySchema }),
  async (req, res) => {
    res.json(await claims.replyToMoreInfo(actor(req), id(req), req.body.comment));
  },
);

claimsRouter.get("/:id/events", async (req, res) => {
  res.json(await claims.listEvents(actor(req), id(req)));
});
