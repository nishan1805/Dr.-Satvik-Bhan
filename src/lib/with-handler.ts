import { ERROR_CODES, HTTP_STATUS } from "@/constants";
import { GENERIC_MESSAGES } from "@/messages";
import { AppError } from "./errors";
import { fail } from "./response";

type Handler = (request: Request) => Promise<Response> | Response;

/** Wraps a route so every thrown error becomes the same response shape. */
export function withHandler(handler: Handler): Handler {
  return async (request) => {
    try {
      return await handler(request);
    } catch (error) {
      if (error instanceof AppError) {
        return fail({ code: error.code, message: error.message }, error.status);
      }
      return fail(
        { code: ERROR_CODES.internal, message: GENERIC_MESSAGES.internalError },
        HTTP_STATUS.internal,
      );
    }
  };
}
