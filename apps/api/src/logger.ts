import { pino, type DestinationStream, type Logger } from "pino";

// Plan P15: logs never contain tokens, cookies, document contents or request
// bodies. pino-http does not log bodies; these paths hide the headers that do
// carry secrets. Logs go to Application Insights later (B11), so this matters.
const REDACT_PATHS = [
  "req.headers.authorization",
  "req.headers.cookie",
  'res.headers["set-cookie"]',
];

export function createLogger(
  options: { level?: string; destination?: DestinationStream } = {},
): Logger {
  return pino(
    {
      level: options.level ?? "info",
      base: { service: "claimsmart-api" },
      redact: { paths: REDACT_PATHS, censor: "[REDACTED]" },
    },
    options.destination,
  );
}
