import { Role } from "@claimsmart/shared";
import { Router } from "express";
import { requireRole } from "../middleware/requireRole";
import { listPolicies } from "../services/claims/claimService";

// GET /api/policies: the signed-in policyholder's own policies (S2, S3).
export const policiesRouter = Router();

policiesRouter.get("/", requireRole(Role.Policyholder), async (req, res) => {
  res.json(await listPolicies({ id: req.user!.id, role: req.user!.role }));
});
