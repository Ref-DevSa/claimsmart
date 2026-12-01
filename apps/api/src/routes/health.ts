import { Router } from "express";

// Used by Azure App Service to check the API is alive. It shows nothing else:
// no versions, settings or database details that could help an attacker.
export const healthRouter = Router();

healthRouter.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});
