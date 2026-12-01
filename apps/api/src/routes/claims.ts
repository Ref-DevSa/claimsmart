import {
  confirmFieldsSchema,
  createClaimSchema,
  DocType,
  replySchema,
  Role,
  submitClaimSchema,
  updateClaimSchema,
  withdrawClaimSchema,
} from "@claimsmart/shared";
import { Router, type Request } from "express";
import { requireRole } from "../middleware/requireRole";
import { uploadOneFile } from "../middleware/upload";
import { validate } from "../middleware/validate";
import * as documents from "../services/documents/documentService";
import type { ExtractionRunner } from "../services/extraction/runner";
import type { StorageService } from "../services/storage";
import { z } from "zod";
import * as claims from "../services/claims/claimService";

// /api/claims (plan 10.1). Thin routes: check the role and the request shape,
// call the service, send the answer. Sign-in is checked before this router.
export const claimsRouter = Router();
const policyholder = requireRole(Role.Policyholder);
const actor = (req: Request) => ({ id: req.user!.id, role: req.user!.role });
const id = (req: Request) => String(req.params.id);
const storage = (req: Request) => req.app.locals.storage as StorageService;
const runner = (req: Request) => req.app.locals.extractionRunner as ExtractionRunner;
const uploadFields = z.strictObject({
  docType: z.enum(Object.values(DocType) as [DocType, ...DocType[]]),
});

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
  await claims.deleteDraft(actor(req), id(req), storage(req));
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

// BR8: upload one Supporting document (multipart form: "file" and "docType").
// The role is checked before the file is read, so assessors never upload anything.
claimsRouter.post(
  "/:id/documents",
  policyholder,
  uploadOneFile,
  validate({ body: uploadFields }),
  async (req, res) => {
    const document = await documents.uploadDocument(
      actor(req),
      id(req),
      req.file!,
      req.body.docType,
      storage(req),
      runner(req),
    );
    res.status(201).json(document);
  },
);

// BR8: a 5-minute, read-only link to open the document.
claimsRouter.get("/:id/documents/:docId/link", async (req, res) => {
  const link = await documents.getDocumentLink(
    actor(req),
    id(req),
    String(req.params.docId),
    storage(req),
  );
  // Memory storage gives a path on this API; make it a full address for the web app.
  const url = new URL(link.url, `${req.protocol}://${req.get("host")}`).toString();
  res.json({ url, expiresAt: link.expiresAt });
});

// BR9: confirm or correct the AI-suggested details of an invoice or quote.
claimsRouter.put(
  "/:id/documents/:docId/fields",
  policyholder,
  validate({ body: confirmFieldsSchema }),
  async (req, res) => {
    res.json(
      await documents.confirmFields(actor(req), id(req), String(req.params.docId), req.body),
    );
  },
);

// BR17: read a document again after the first try failed.
claimsRouter.post("/:id/documents/:docId/extraction", policyholder, async (req, res) => {
  const document = await documents.retryExtraction(
    actor(req),
    id(req),
    String(req.params.docId),
    runner(req),
  );
  res.status(202).json(document);
});
