import { z } from "zod";

// Plan Section 6. The API checks every setting when it starts and refuses to run
// with a clear list of problems, instead of failing later in a confusing way.

const required = () => z.string({ error: "is required" }).min(1, "is required");
const optional = () => z.string().min(1).optional();

const schema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().int().min(1).max(65535).default(3001),
    WEB_ORIGIN: z.url({ error: "must be a web address, e.g. http://localhost:5173" }),
    MONGODB_URI: required(),
    AUTH_MODE: z.enum(["mock", "entra"]).default("mock"),
    MOCK_AUTH_SIGNING_KEY: optional(),
    ENTRA_TENANT_ID: optional(),
    ENTRA_TENANT_SUBDOMAIN: optional(),
    ENTRA_API_CLIENT_ID: optional(),
    STORAGE_MODE: z.enum(["memory", "azurite", "azure"]).default("memory"),
    AZURE_STORAGE_ACCOUNT_URL: optional(),
    AZURITE_CONNECTION_STRING: optional(),
    BLOB_CONTAINER: z.string().min(3).default("claim-documents"),
    EXTRACTION_MODE: z.enum(["mock", "content-understanding", "off"]).default("mock"),
    CONTENTUNDERSTANDING_ENDPOINT: optional(),
    APPLICATIONINSIGHTS_CONNECTION_STRING: optional(),
  })
  .superRefine((c, ctx) => {
    const need = (path: keyof typeof c, why: string) => {
      if (!c[path])
        ctx.addIssue({ code: "custom", path: [path], message: `is required when ${why}` });
    };

    // "memory" = a throw-away database with fresh demo data, for local development only.
    if (c.MONGODB_URI === "memory" && c.NODE_ENV === "production") {
      ctx.addIssue({
        code: "custom",
        path: ["MONGODB_URI"],
        message: "MONGODB_URI=memory is not allowed in production.",
      });
    }

    if (c.AUTH_MODE === "mock") {
      // T-SEC-12: mock sign-in can never run in production.
      if (c.NODE_ENV === "production") {
        ctx.addIssue({
          code: "custom",
          path: ["AUTH_MODE"],
          message: "AUTH_MODE=mock is not allowed in production.",
        });
      }
      if (!c.MOCK_AUTH_SIGNING_KEY || c.MOCK_AUTH_SIGNING_KEY.length < 32) {
        ctx.addIssue({
          code: "custom",
          path: ["MOCK_AUTH_SIGNING_KEY"],
          message: "must be at least 32 characters when AUTH_MODE=mock",
        });
      }
    }
    if (c.AUTH_MODE === "entra") {
      need("ENTRA_TENANT_ID", "AUTH_MODE=entra");
      need("ENTRA_TENANT_SUBDOMAIN", "AUTH_MODE=entra");
      need("ENTRA_API_CLIENT_ID", "AUTH_MODE=entra");
    }
    if (c.STORAGE_MODE === "azure") need("AZURE_STORAGE_ACCOUNT_URL", "STORAGE_MODE=azure");
    if (c.STORAGE_MODE === "azurite") need("AZURITE_CONNECTION_STRING", "STORAGE_MODE=azurite");
    if (c.EXTRACTION_MODE === "content-understanding") {
      need("CONTENTUNDERSTANDING_ENDPOINT", "EXTRACTION_MODE=content-understanding");
    }
  });

export type Config = z.infer<typeof schema>;

export class ConfigError extends Error {
  override name = "ConfigError";
}

/** Reads settings (normally process.env). Empty values count as missing. */
export function loadConfig(env: Record<string, string | undefined>): Config {
  const cleaned = Object.fromEntries(
    Object.entries(env).filter(([, value]) => value !== undefined && value.trim() !== ""),
  );
  const result = schema.safeParse(cleaned);
  if (!result.success) {
    // Only setting names and rules are shown, never the values (they may be secret).
    const problems = result.error.issues.map((issue) => {
      const name = issue.path.join(".") || "settings";
      return issue.message.startsWith(name) || /^[A-Z_]+=/.test(issue.message)
        ? `- ${issue.message}`
        : `- ${name}: ${issue.message}`;
    });
    throw new ConfigError(
      `ClaimSmart API cannot start. Fix these settings in apps/api/.env:\n${problems.join("\n")}`,
    );
  }
  return result.data;
}
