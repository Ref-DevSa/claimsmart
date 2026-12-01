import mongoose from "mongoose";
import type { Logger } from "pino";

// Indexes are created on purpose by ensureIndexes() (seed script), not
// automatically on every start: Cosmos DB charges request units for index
// builds and can only add unique indexes to empty collections (plan 8.2).
mongoose.set("autoIndex", false);
mongoose.set("autoCreate", false);
// Only fields in the schema are saved; unknown fields are dropped.
mongoose.set("strictQuery", true);

const THROTTLED_CODES = new Set([16500, 429]);

/**
 * Runs a database call and retries it a few times, waiting a bit longer each
 * time, if Cosmos DB says it is busy (the free 1 000 RU/s are briefly used up).
 */
export async function withCosmosRetry<T>(
  fn: () => Promise<T>,
  options: { attempts?: number; baseDelayMs?: number } = {},
): Promise<T> {
  const attempts = options.attempts ?? 4;
  const baseDelayMs = options.baseDelayMs ?? 100;
  for (let attempt = 1; ; attempt++) {
    try {
      return await fn();
    } catch (error) {
      const code = (error as { code?: number }).code;
      if (!THROTTLED_CODES.has(code ?? -1) || attempt >= attempts) throw error;
      await new Promise((resolve) => setTimeout(resolve, baseDelayMs * 2 ** (attempt - 1)));
    }
  }
}

export async function connectDb(uri: string, logger: Logger): Promise<void> {
  await withCosmosRetry(() => mongoose.connect(uri, { serverSelectionTimeoutMS: 10_000 }));
  // Log the database name only: the connection string can contain a password.
  logger.info({ database: mongoose.connection.name }, "Connected to the database");
}

export async function disconnectDb(): Promise<void> {
  await mongoose.disconnect();
}
