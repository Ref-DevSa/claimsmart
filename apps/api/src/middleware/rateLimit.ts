import { rateLimit } from "express-rate-limit";

export interface RateLimitOptions {
  windowMs: number;
  limit: number;
}

// PRD 12.3: about 100 requests per minute. Counted per IP address for now;
// B3 switches the key to the signed-in user so people on one Wi-Fi don't share a limit.
export const DEFAULT_RATE_LIMIT: RateLimitOptions = { windowMs: 60_000, limit: 100 };

export function rateLimiter(options: RateLimitOptions = DEFAULT_RATE_LIMIT) {
  return rateLimit({
    windowMs: options.windowMs,
    limit: options.limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    handler: (_req, res) => {
      res.status(429).json({
        error: {
          code: "RATE_LIMITED",
          message: "Too many requests. Please wait a minute and try again.",
        },
      });
    },
  });
}
