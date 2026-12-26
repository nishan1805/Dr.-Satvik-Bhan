import { z } from "zod";
import { FORM_REQUEST_HEADER, FORM_REQUEST_VALUE } from "@/constants";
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

/** An id from a dynamic route; anything that is not a UUID cannot exist. */
export async function readIdParam<Key extends string = "id">(
  context: { params: Promise<Record<Key, string>> },
  key: Key = "id" as Key,
): Promise<string> {
  const id = (await context.params)[key];
  if (z.uuid().safeParse(id).success) return id;
  throw new AppError(ERROR_CODES.notFound, GENERIC_MESSAGES.notFound, HTTP_STATUS.notFound);
}

/** A part of a dynamic route that must be one of these words. */
export async function readChoiceParam<const Choice extends string>(
  context: { params: Promise<Record<string, string>> },
  key: string,
  choices: readonly Choice[],
): Promise<Choice> {
  const value = (await context.params)[key];
  const found = choices.find((choice) => choice === value);
  if (found) return found;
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

/** Reads a form with files and validates its text fields. */
export async function readFormBody<T>(
  request: Request,
  schema: z.ZodType<T>,
): Promise<{ input: T; files: Record<string, File> }> {
  // Any site can post a form; only this app's own script can add the header.
  if (request.headers.get(FORM_REQUEST_HEADER) !== FORM_REQUEST_VALUE) {
    throw invalidRequest(VALIDATION_MESSAGES.invalidRequest);
  }
  const form = await request.formData().catch(() => null);
  if (!form) throw invalidRequest(VALIDATION_MESSAGES.invalidRequest);
  const entries = [...form.entries()];
  const text = entries.filter(([, value]) => typeof value === "string");
  const files = entries.filter(([, value]) => typeof value !== "string" && value.size > 0);
  return {
    input: parseInput(Object.fromEntries(text), schema),
    files: Object.fromEntries(files) as Record<string, File>,
  };
}

/** Best-effort caller address for rate limiting; only as trustworthy as the hosting proxy. */
export function readClientIp(request: Request): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}
