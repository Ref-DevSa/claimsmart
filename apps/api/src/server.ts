import { createApp } from "./app";
import { ConfigError, loadConfig, type Config } from "./config";
import { createLogger } from "./logger";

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
const app = createApp({ config, logger });

app.listen(config.PORT, (error) => {
  if (error) {
    logger.fatal({ err: error }, "API could not start");
    process.exit(1);
  }
  logger.info(`ClaimSmart API listening on http://localhost:${config.PORT}`);
});
