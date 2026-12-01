import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

let mongo: MongoMemoryServer | undefined;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo?.stop();
});

describe("T-SETUP-7 in-memory MongoDB for integration tests", () => {
  it("answers a ping", async () => {
    const result = await mongoose.connection.db!.admin().ping();
    expect(result.ok).toBe(1);
  });
});
