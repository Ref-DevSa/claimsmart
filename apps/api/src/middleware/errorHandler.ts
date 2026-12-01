import type { ErrorRequestHandler, RequestHandler } from "express";
import type { Logger } from "pino";

export interface FieldError {
  path: string;
  message: string;
}

/** An error we expect (bad input, not found, conflict). Its message is safe to show. */
export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly fields?: FieldError[],
  ) {
    super(message);
    this.name = "HttpError";
  }
}

// PRD 12.2 and S11 wording for the messages people can see.
export const MESSAGES = {
  notFound: "We couldn't find that page.",
  forbidden: "You don't have access to this page.",
  server: "Something went wrong on our side. Please try again.",
} as const;

export const notFound: RequestHandler = (_req, res) => {
  res.status(404).json({ error: { code: "NOT_FOUND", message: MESSAGES.notFound } });
};

export function errorHandler(logger: Logger): ErrorRequestHandler {
  return (err, _req, res, next) => {
    if (res.headersSent) return next(err);

    if (err instanceof HttpError) {
      const body: Record<string, unknown> = { code: err.code, message: err.message };
      if (err.fields) body.fields = err.fields;
      res.status(err.status).json({ error: body });
      return;
    }

    // Errors raised by express.json() while reading the request body.
    if (err?.type === "entity.parse.failed") {
      res
        .status(400)
        .json({ error: { code: "INVALID_JSON", message: "The request body is not valid JSON." } });
      return;
    }
    if (err?.type === "entity.too.large") {
      res
        .status(413)
        .json({ error: { code: "PAYLOAD_TOO_LARGE", message: "The request is too large." } });
      return;
    }

    // Anything else is a bug: log it for us, show nothing internal to the user.
    logger.error({ err }, "Unhandled error");
    res.status(500).json({ error: { code: "INTERNAL", message: MESSAGES.server } });
  };
}
