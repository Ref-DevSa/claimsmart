import type { RequestHandler } from "express";
import type { ZodType } from "zod";
import { HttpError, type FieldError } from "./errorHandler";

interface Schemas {
  body?: ZodType;
  query?: ZodType;
  params?: ZodType;
}

/**
 * Checks the request against zod schemas before the route runs (plan P11).
 * Use z.strictObject so unknown fields are rejected: a user can't sneak in
 * `status: "Approved"`. Valid body data replaces req.body (trimmed, typed);
 * valid query and params are put in res.locals.query / res.locals.params.
 */
export function validate(schemas: Schemas): RequestHandler {
  return (req, res, next) => {
    const fields: FieldError[] = [];
    for (const part of ["body", "query", "params"] as const) {
      const schema = schemas[part];
      if (!schema) continue;
      const result = schema.safeParse(req[part] ?? {});
      if (!result.success) {
        for (const issue of result.error.issues) {
          fields.push({ path: issue.path.join(".") || part, message: issue.message });
        }
      } else if (part === "body") {
        req.body = result.data;
      } else {
        res.locals[part] = result.data;
      }
    }
    if (fields.length > 0) {
      next(
        new HttpError(400, "VALIDATION_FAILED", "Some details are missing or not valid.", fields),
      );
      return;
    }
    next();
  };
}
