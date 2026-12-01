// One interface for where documents are kept (plan Section 5). Three versions:
//   memory  - in this process; for tests and quick local development
//   azurite - Microsoft's Blob Storage emulator on this computer
//   azure   - real Azure Blob Storage with a managed identity (B11)
// The rest of the API only ever talks to this interface.

export interface ReadLink {
  /** Opens the file without signing in. Absolute for Blob Storage; a path for memory storage. */
  url: string;
  expiresAt: Date;
}

export interface ReadLinkOptions {
  expiresInSeconds: number;
  /** Shown as the download name ("inline", so it opens in the browser). */
  fileName?: string;
  contentType?: string;
}

export interface StorageService {
  upload(blobName: string, data: Buffer, contentType: string): Promise<void>;
  download(blobName: string): Promise<Buffer>;
  /** Deleting something that is already gone is not an error. */
  delete(blobName: string): Promise<void>;
  /** BR8: a signed, read-only link that expires. */
  getReadUrl(blobName: string, options: ReadLinkOptions): Promise<ReadLink>;
}

/** `inline; filename="..."` with characters that could break the header removed. */
export function inlineDisposition(fileName?: string): string | undefined {
  if (!fileName) return undefined;
  const safe = fileName.replace(/[^\w.\- ]/g, "_").slice(0, 150);
  return `inline; filename="${safe}"`;
}
