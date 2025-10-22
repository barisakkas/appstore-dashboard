import { z } from "zod";

export const statusEnum = z.enum([
  "pending",
  "approved",
  "rejected",
  "flagged",
]);

export const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().optional().default(""),
  status: statusEnum.optional(),
});

export const mutateBodySchema = z.object({
  action: z.enum(["approve", "reject", "flag"]),
});

export type ListQuery = z.infer<typeof listQuerySchema>;
export type MutateBody = z.infer<typeof mutateBodySchema>;
