import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import { afterAll, afterEach, beforeAll } from "vitest";
import { ensureIndexes } from "../../src/models";

/**
 * Gives a test file its own empty in-memory MongoDB.
 * Call once at the top of a test file. Data is wiped after every test so
 * tests never depend on each other.
 */
export function useMemoryDb(options: { clearAfterEach?: boolean } = {}) {
  let mongo: MongoMemoryServer | undefined;

  beforeAll(async () => {
    mongo = await MongoMemoryServer.create();
    await mongoose.connect(mongo.getUri());
    await ensureIndexes();
  });

  if (options.clearAfterEach !== false) {
    afterEach(async () => {
      // The raw driver is used on purpose: the ClaimEvent model forbids deletes.
      const db = mongoose.connection.db!;
      for (const { name } of await db.listCollections().toArray()) {
        await db.collection(name).deleteMany({});
      }
    });
  }

  afterAll(async () => {
    await mongoose.disconnect();
    await mongo?.stop();
  });
}
