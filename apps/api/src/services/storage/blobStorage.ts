import { BlobSASPermissions, BlobServiceClient } from "@azure/storage-blob";
import { inlineDisposition, type StorageService } from "./storageService";

// Azure Blob Storage through @azure/storage-blob 12.34.0. Checked on 01 Dec 2026
// against Microsoft Learn (storage-blob readme, updated 25 Sep 2026; service SAS
// page, updated 24 Nov 2026) and the package's own type definitions.
//
// This version signs links with the account key from a connection string, which
// is how Azurite (the local emulator) works. In Azure (B11) the API will use its
// managed identity and a "user delegation" SAS instead, so no key is stored at all.

export function createBlobStorage(options: {
  connectionString: string;
  container: string;
}): StorageService {
  const container = BlobServiceClient.fromConnectionString(
    options.connectionString,
  ).getContainerClient(options.container);
  // Create the container once, the first time it is needed. No `access` option:
  // the container stays PRIVATE, so files only open through signed links (BR8).
  let ready: Promise<unknown> | undefined;
  const ensureContainer = () => (ready ??= container.createIfNotExists());
  const blob = (name: string) => container.getBlockBlobClient(name);

  return {
    async upload(blobName, data, contentType) {
      await ensureContainer();
      await blob(blobName).uploadData(data, { blobHTTPHeaders: { blobContentType: contentType } });
    },

    async download(blobName) {
      await ensureContainer();
      return blob(blobName).downloadToBuffer();
    },

    async delete(blobName) {
      await ensureContainer();
      await blob(blobName).deleteIfExists();
    },

    async getReadUrl(blobName, { expiresInSeconds, fileName, contentType }) {
      await ensureContainer();
      const expiresAt = new Date(Date.now() + expiresInSeconds * 1000);
      const url = await blob(blobName).generateSasUrl({
        permissions: BlobSASPermissions.parse("r"), // read only
        expiresOn: expiresAt,
        contentDisposition: inlineDisposition(fileName),
        contentType,
      });
      return { url, expiresAt };
    },
  };
}
