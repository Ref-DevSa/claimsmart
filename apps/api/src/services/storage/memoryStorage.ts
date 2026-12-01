import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import type { ReadLinkOptions, StorageService } from "./storageService";

// Files kept in this process's memory (lost on restart). For tests and local
// development only. Its read links copy how an Azure SAS link works: the link
// itself carries what it opens and until when, signed so it can't be changed.

export class LinkError extends Error {
  constructor(readonly reason: "invalid" | "expired" | "missing") {
    super(`Link ${reason === "missing" ? "file not found" : reason}`);
    this.name = "LinkError";
  }
}

interface StoredFile {
  data: Buffer;
  contentType: string;
}

export interface MemoryStorage extends StorageService {
  /** Checks a signed link token and returns the file it points to. */
  openSignedLink(token: string): Promise<{ data: Buffer; contentType: string; fileName?: string }>;
}

export function createMemoryStorage(options: { now?: () => Date } = {}): MemoryStorage {
  const now = options.now ?? (() => new Date());
  const files = new Map<string, StoredFile>();
  // A new random key every time the process starts: old links stop working on restart.
  const key = randomBytes(32);
  const sign = (payload: string) => createHmac("sha256", key).update(payload).digest("base64url");

  return {
    async upload(blobName, data, contentType) {
      files.set(blobName, { data: Buffer.from(data), contentType });
    },

    async download(blobName) {
      const file = files.get(blobName);
      if (!file) throw new Error(`File not found: ${blobName}`);
      return Buffer.from(file.data);
    },

    async delete(blobName) {
      files.delete(blobName);
    },

    async getReadUrl(blobName, { expiresInSeconds, fileName }: ReadLinkOptions) {
      const expiresAt = new Date(now().getTime() + expiresInSeconds * 1000);
      const payload = Buffer.from(
        JSON.stringify({ b: blobName, e: expiresAt.getTime(), n: fileName }),
      ).toString("base64url");
      return { url: `/api/files/${payload}.${sign(payload)}`, expiresAt };
    },

    async openSignedLink(token) {
      const [payload, signature] = token.split(".");
      if (!payload || !signature) throw new LinkError("invalid");
      const expected = Buffer.from(sign(payload));
      const given = Buffer.from(signature);
      // Constant-time compare, so the signature can't be guessed byte by byte.
      if (expected.length !== given.length || !timingSafeEqual(expected, given)) {
        throw new LinkError("invalid");
      }
      const { b, e, n } = JSON.parse(Buffer.from(payload, "base64url").toString()) as {
        b: string;
        e: number;
        n?: string;
      };
      if (now().getTime() > e) throw new LinkError("expired");
      const file = files.get(b);
      if (!file) throw new LinkError("missing");
      return { data: Buffer.from(file.data), contentType: file.contentType, fileName: n };
    },
  };
}
