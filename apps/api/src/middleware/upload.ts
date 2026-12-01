import { MAX_FILE_SIZE_BYTES } from "@claimsmart/shared";
import type { RequestHandler } from "express";
import multer from "multer";
import { MESSAGES } from "../services/documents/documentService";
import { HttpError } from "./errorHandler";

// Reads ONE file from a multipart form into memory (never onto the server's disk),
// stopping as soon as it passes 10 MB (BR8). The file is then checked and sent to
// storage by the document service.
const reader = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE_BYTES, files: 1, fields: 5, fieldSize: 1024 },
  // Browsers send file names as UTF-8; multer would otherwise read them as Latin-1.
  defParamCharset: "utf8",
}).single("file");

export const uploadOneFile: RequestHandler = (req, res, next) => {
  reader(req, res, (error?: unknown) => {
    if (error instanceof multer.MulterError) {
      if (error.code === "LIMIT_FILE_SIZE") {
        return next(new HttpError(413, "FILE_TOO_LARGE", MESSAGES.fileTooLarge));
      }
      return next(
        new HttpError(400, "VALIDATION_FAILED", "Some details are missing or not valid.", [
          { path: "file", message: error.message },
        ]),
      );
    }
    if (error) return next(error);
    if (!req.file) {
      return next(
        new HttpError(400, "VALIDATION_FAILED", "Some details are missing or not valid.", [
          { path: "file", message: "Please choose a file." },
        ]),
      );
    }
    next();
  });
};
