import { z } from "zod";
import { DEFAULT_PAGE_SIZE, FIRST_PAGE_NUMBER, MAX_PAGE_SIZE, MIN_PAGE_SIZE } from "@/constants";

/** Query schema shared by every paginated list endpoint. */
export const paginationSchema = z.object({
  page: z.coerce.number().int().min(FIRST_PAGE_NUMBER).default(FIRST_PAGE_NUMBER),
  pageSize: z.coerce
    .number()
    .int()
    .min(MIN_PAGE_SIZE)
    .max(MAX_PAGE_SIZE)
    .default(DEFAULT_PAGE_SIZE),
});

/** Validated input for a paginated list request. */
export type PaginationInput = z.infer<typeof paginationSchema>;

/** Response schema for the health probe. */
export const healthResponseSchema = z.object({
  status: z.literal("ok"),
  time: z.string().datetime(),
});

/** Response type for the health probe. */
export type HealthResponse = z.infer<typeof healthResponseSchema>;
