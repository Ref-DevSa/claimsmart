import cors from "cors";
import express from "express";
import helmet from "helmet";
import { pinoHttp } from "pino-http";
import type { Logger } from "pino";
import type { Config } from "./config";
import { authenticate } from "./middleware/auth";
import { errorHandler, notFound } from "./middleware/errorHandler";
import {
  DEFAULT_RATE_LIMIT,
  DEFAULT_USER_RATE_LIMIT,
  rateLimiter,
  userRateLimiter,
  type RateLimitOptions,
} from "./middleware/rateLimit";
import { assessorRouter } from "./routes/assessor";
import { claimsRouter } from "./routes/claims";
import { devTokenRouter } from "./routes/devToken";
import { policiesRouter } from "./routes/policies";
import { healthRouter } from "./routes/health";
import { meRouter } from "./routes/me";
import { filesRouter } from "./routes/files";
import { createTokenVerifier, type TokenVerifier } from "./services/auth";
import { createExtractionService, type ExtractionService } from "./services/extraction";
import { createExtractionRunner } from "./services/extraction/runner";
import { createStorage, type StorageService } from "./services/storage";
import type { MemoryStorage } from "./services/storage/memoryStorage";

export interface AppOptions {
  config: Config;
  logger: Logger;
  rateLimit?: RateLimitOptions;
  userRateLimit?: RateLimitOptions;
  verifier?: TokenVerifier;
  storage?: StorageService;
  extraction?: ExtractionService;
  /** How long to wait for the AI before giving up (BR17). Default 20 s. */
  extractionTimeoutMs?: number;
}

/**
 * Builds the Express app without starting it, so tests can call it directly
 * with Supertest. server.ts is the only place that listens on a port.
 * The order of the middleware matters: log → security headers → CORS →
 * rate limit → read body → routes → 404 → error handler.
 */
export function createApp({
  config,
  logger,
  rateLimit = DEFAULT_RATE_LIMIT,
  userRateLimit = DEFAULT_USER_RATE_LIMIT,
  verifier = createTokenVerifier(config),
  storage = createStorage(config),
  extraction = createExtractionService(config),
  extractionTimeoutMs,
}: AppOptions) {
  const app = express();
  // Routes reach the document storage through app.locals (one per app instance).
  app.locals.storage = storage;
  app.locals.extractionRunner = createExtractionRunner({
    service: extraction,
    storage,
    logger,
    timeoutMs: extractionTimeoutMs,
  });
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

  // Public routes.
  app.use("/api", healthRouter);
  // Signed document links, when files are kept in memory (development and tests).
  if ("openSignedLink" in storage) {
    app.use("/api/files", filesRouter(storage as MemoryStorage, config.WEB_ORIGIN));
  }
  if (config.AUTH_MODE === "mock" && config.NODE_ENV !== "production") {
    app.use("/api/dev", devTokenRouter(config.MOCK_AUTH_SIGNING_KEY!));
  }

  // Protected routes: each is mounted on its own path with sign-in checked first,
  // so unknown paths still answer 404 and every real route answers 401 without a token.
  const signedIn = [authenticate(verifier), userRateLimiter(userRateLimit)];
  app.use("/api/me", signedIn, meRouter);
  app.use("/api/policies", signedIn, policiesRouter);
  app.use("/api/claims", signedIn, claimsRouter);
  app.use("/api/assessor", signedIn, assessorRouter);

  app.use(notFound);
  app.use(errorHandler(logger));
  return app;
}
