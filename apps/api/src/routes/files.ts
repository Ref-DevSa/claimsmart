import { Router } from "express";
import { LinkError, type MemoryStorage } from "../services/storage/memoryStorage";

// GET /api/files/:token: opens a document from a signed link when files are kept
// in memory (tests and local development). In Azure, links point straight to
// Blob Storage instead, so this route is only mounted when STORAGE_MODE=memory.
// Read only: there is no PUT or DELETE here.
const EXPIRED = {
  code: "LINK_EXPIRED",
  message: "This link has expired. Please close and open the document again.",
};

export function filesRouter(storage: MemoryStorage, webOrigin: string) {
  const router = Router();
  router.get("/:token", async (req, res) => {
    try {
      const file = await storage.openSignedLink(req.params.token);
      res.set({
        "Content-Type": file.contentType,
        "Content-Disposition": `inline${file.fileName ? `; filename="${file.fileName.replace(/[^\w.\- ]/g, "_")}"` : ""}`,
        "Cache-Control": "private, no-store",
        // The web app runs on another origin and shows the file in an <iframe>/<img>.
        "Cross-Origin-Resource-Policy": "cross-origin",
        // S8 shows PDFs in an <iframe>, so the web app (and only the web app) may frame them.
        "Content-Security-Policy": `frame-ancestors 'self' ${webOrigin}`,
      });
      res.removeHeader("X-Frame-Options");
      res.send(file.data);
    } catch (error) {
      if (!(error instanceof LinkError)) throw error;
      // Invalid, expired or missing all look the same, so links can't be probed.
      res.status(403).json({ error: EXPIRED });
    }
  });
  return router;
}
