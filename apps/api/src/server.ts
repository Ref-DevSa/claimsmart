import { createApp } from "./app";
import { ConfigError, loadConfig, type Config } from "./config";
import { connectDb } from "./db/connection";
import { createLogger } from "./logger";
import { createStorage } from "./services/storage";

// The only file that starts the server. Everything else is testable without a port.
let config: Config;
try {
  config = loadConfig(process.env);
} catch (error) {
  if (error instanceof ConfigError) {
    console.error(error.message);
    process.exit(1);
  }
  throw error;
}

const logger = createLogger({ level: config.NODE_ENV === "production" ? "info" : "debug" });

let databaseUri = config.MONGODB_URI;
if (databaseUri === "memory") {
  // Local development without installing MongoDB: start a throw-away database
  // and load the fictional demo data. Every restart begins with fresh data.
  // (The packages are only needed in development, so they are loaded here.)
  const { MongoMemoryServer } = await import("mongodb-memory-server");
  const mongo = await MongoMemoryServer.create();
  databaseUri = mongo.getUri("claimsmart");
  process.on("exit", () => void mongo.stop());
}

await connectDb(databaseUri, logger);

if (config.MONGODB_URI === "memory") {
  const { seedDatabase } = await import("./seed/seed");
  await seedDatabase();
  logger.info("Using an in-memory database with fresh fictional demo data");
}

// One storage for the whole API. Outside production, put the fictional files
// behind the seeded documents (memory storage forgets them on every restart).
const storage = createStorage(config);
if (config.NODE_ENV !== "production" && config.STORAGE_MODE !== "azure") {
  const { storeSeedFiles } = await import("./seed/seedFiles");
  const stored = await storeSeedFiles(storage);
  logger.info({ stored }, "Loaded the fictional files for the seeded documents");
}

const app = createApp({ config, logger, storage });
app.listen(config.PORT, (error) => {
  if (error) {
    logger.fatal({ err: error }, "API could not start");
    process.exit(1);
  }
  logger.info(`ClaimSmart API listening on http://localhost:${config.PORT}`);
});
