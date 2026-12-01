import cors from "cors";
import express from "express";
import helmet from "helmet";
import { pinoHttp } from "pino-http";
import type { Logger } from "pino";
import type { Config } from "./config";
import { errorHandler, notFound } from "./middleware/errorHandler";
import { DEFAULT_RATE_LIMIT, rateLimiter, type RateLimitOptions } from "./middleware/rateLimit";
import { healthRouter } from "./routes/health";

export interface AppOptions {
  config: Config;
  logger: Logger;
  rateLimit?: RateLimitOptions;
}

/**
 * Builds the Express app without starting it, so tests can call it directly
 * with Supertest. server.ts is the only place that listens on a port.
 * The order of the middleware matters: log → security headers → CORS →
 * rate limit → read body → routes → 404 → error handler.
 */
export function createApp({ config, logger, rateLimit = DEFAULT_RATE_LIMIT }: AppOptions) {
  const app = express();
  app.disable("x-powered-by");
  // On Azure App Service, requests arrive through one proxy; trust it so the
  // rate limiter sees the real client address.
  app.set("trust proxy", config.NODE_ENV === "production" ? 1 : false);

  app.use(pinoHttp({ logger }));
  app.use(helmet());
  // An array means: only this exact origin gets the CORS header (plan P13).
  app.use(cors({ origin: [config.WEB_ORIGIN] }));
  app.use(rateLimiter(rateLimit));
  app.use(express.json({ limit: "100kb" }));

  app.use("/api", healthRouter);

  app.use(notFound);
  app.use(errorHandler(logger));
  return app;
}
