import {
  decisionSchema,
  queueQuerySchema,
  Role,
  startReviewSchema,
  type QueueQuery,
} from "@claimsmart/shared";
import { Router, type Request } from "express";
import { requireRole } from "../middleware/requireRole";
import { validate } from "../middleware/validate";
import * as assessor from "../services/claims/assessorService";

// /api/assessor (plan 10.1). Every route here is for assessors only (plan P4);
// sign-in is checked before this router.
export const assessorRouter = Router();
assessorRouter.use(requireRole(Role.Assessor));

const actor = (req: Request) => ({ id: req.user!.id, role: req.user!.role });
const id = (req: Request) => String(req.params.id);

assessorRouter.get("/claims", validate({ query: queueQuerySchema }), async (req, res) => {
  res.json(await assessor.listQueue(actor(req), res.locals.query as QueueQuery));
});

assessorRouter.get("/summary", async (_req, res) => {
  res.json(await assessor.queueSummary());
});

assessorRouter.post(
  "/claims/:id/start-review",
  validate({ body: startReviewSchema }),
  async (req, res) => {
    res.json(await assessor.startReview(actor(req), id(req), req.body.takeOver === true));
  },
);

assessorRouter.post(
  "/claims/:id/decision",
  validate({ body: decisionSchema }),
  async (req, res) => {
    res.json(await assessor.decide(actor(req), id(req), req.body));
  },
);
