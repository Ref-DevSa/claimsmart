import { rateLimit, type Options } from "express-rate-limit";

export interface RateLimitOptions {
  windowMs: number;
  limit: number;
}

// Two limits (PRD 12.3):
// - per IP address, before sign-in is checked: a generous outer limit that stops
//   floods, high enough for an office of people sharing one internet connection;
// - per signed-in user, after sign-in is checked: about 100 requests a minute,
//   so one person can't use up the limit for everyone on their Wi-Fi.
export const DEFAULT_RATE_LIMIT: RateLimitOptions = { windowMs: 60_000, limit: 300 };
export const DEFAULT_USER_RATE_LIMIT: RateLimitOptions = { windowMs: 60_000, limit: 100 };

const handler: Options["handler"] = (_req, res) => {
  res.status(429).json({
    error: {
      code: "RATE_LIMITED",
      message: "Too many requests. Please wait a minute and try again.",
    },
  });
};

export function rateLimiter(options: RateLimitOptions = DEFAULT_RATE_LIMIT) {
  return rateLimit({
    windowMs: options.windowMs,
    limit: options.limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    handler,
  });
}

/** Counts requests per signed-in user. Use after authenticate. */
export function userRateLimiter(options: RateLimitOptions = DEFAULT_USER_RATE_LIMIT) {
  return rateLimit({
    windowMs: options.windowMs,
    limit: options.limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    keyGenerator: (req) => `user:${req.user!.id}`,
    handler,
  });
}
