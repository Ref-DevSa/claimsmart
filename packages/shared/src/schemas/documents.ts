import { z } from "zod";

// PUT /api/claims/:id/documents/:docId/fields (BR9). One entry per field the
// person confirms or corrects; each field has its own value type.

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Must be a date like 2026-11-19.")
  .refine((s) => !Number.isNaN(Date.parse(`${s}T00:00:00Z`)), "Must be a real date.");

export const confirmFieldsSchema = z.strictObject({
  fields: z
    .array(
      z.discriminatedUnion("name", [
        z.strictObject({ name: z.literal("supplier"), value: z.string().trim().min(1).max(120) }),
        z.strictObject({ name: z.literal("documentDate"), value: isoDate }),
        z.strictObject({
          name: z.literal("totalAmount"),
          value: z.number().int("Must be whole cents.").positive(),
        }),
        z.strictObject({
          name: z.literal("description"),
          value: z.string().trim().min(1).max(500),
        }),
      ]),
    )
    .min(1)
    .max(4),
});

export type ConfirmFieldsInput = z.infer<typeof confirmFieldsSchema>;
