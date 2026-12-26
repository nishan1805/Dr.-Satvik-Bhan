import { INTERNAL_SECRET_HEADER } from "@/constants";
import { ERROR_CODES, HTTP_STATUS } from "@/constants/enum";
import { GENERIC_MESSAGES } from "@/messages";
import { readServerEnv } from "./env";
import { AppError } from "./errors";

/** Verifies the shared secret on service-to-service requests. */
export function requireInternalAccess(request: Request): void {
  const expected = readServerEnv().API_INTERNAL_SECRET;
  if (request.headers.get(INTERNAL_SECRET_HEADER) !== expected) {
    throw new AppError(
      ERROR_CODES.unauthorized,
      GENERIC_MESSAGES.unauthorized,
      HTTP_STATUS.unauthorized,
    );
  }
}
