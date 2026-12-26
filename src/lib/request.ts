import { z } from "zod";
import { ERROR_CODES, HTTP_STATUS } from "@/constants/enum";
import { GENERIC_MESSAGES, VALIDATION_MESSAGES } from "@/messages";
import { AppError } from "./errors";

function invalidRequest(message: string, fields?: Record<string, string>): AppError {
  return new AppError(ERROR_CODES.validation, message, HTTP_STATUS.badRequest, fields);
}

/** The first message of each field that failed. */
function toFieldErrors(issues: z.ZodError["issues"]): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const { path, message } of issues) {
    if (path.length) fields[String(path[0])] ??= message;
  }
  return fields;
}

function parseInput<T>(input: unknown, schema: z.ZodType<T>): T {
  const result = schema.safeParse(input);
  if (result.success) return result.data;
  const { issues } = result.error;
  const message = issues[0]?.message ?? VALIDATION_MESSAGES.invalidRequest;
  throw invalidRequest(message, toFieldErrors(issues));
}

/** Validates the query string of a request. */
export function readQuery<T>(request: Request, schema: z.ZodType<T>): T {
  return parseInput(Object.fromEntries(new URL(request.url).searchParams), schema);
}

/** The `[id]` of a dynamic route; anything that is not a UUID cannot exist. */
export async function readIdParam(context: { params: Promise<{ id: string }> }): Promise<string> {
  const { id } = await context.params;
  if (z.uuid().safeParse(id).success) return id;
  throw new AppError(ERROR_CODES.notFound, GENERIC_MESSAGES.notFound, HTTP_STATUS.notFound);
}

/** Reads and validates a JSON body. Requiring JSON also blocks cross-site form posts. */
export async function readJsonBody<T>(request: Request, schema: z.ZodType<T>): Promise<T> {
  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    throw invalidRequest(VALIDATION_MESSAGES.invalidRequest);
  }
  const body: unknown = await request.json().catch(() => null);
  return parseInput(body, schema);
}

/** Best-effort caller address for rate limiting; only as trustworthy as the hosting proxy. */
export function readClientIp(request: Request): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}
