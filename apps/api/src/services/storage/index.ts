import type { Config } from "../../config";
import { createBlobStorage } from "./blobStorage";
import { createMemoryStorage } from "./memoryStorage";
import type { StorageService } from "./storageService";

export type { StorageService } from "./storageService";

/** Picks where documents are kept from STORAGE_MODE. */
export function createStorage(config: Config): StorageService {
  if (config.STORAGE_MODE === "memory") return createMemoryStorage();
  if (config.STORAGE_MODE === "azurite") {
    return createBlobStorage({
      connectionString: config.AZURITE_CONNECTION_STRING!,
      container: config.BLOB_CONTAINER,
    });
  }
  // B11 adds Azure Blob Storage with the API's managed identity, after checking
  // the current Microsoft docs (plan Rule 13).
  const notYet = async (): Promise<never> => {
    throw new Error("STORAGE_MODE=azure is added in build milestone B11.");
  };
  return { upload: notYet, download: notYet, delete: notYet, getReadUrl: notYet };
}
