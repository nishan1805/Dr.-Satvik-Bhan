import { ERROR_CODES, HTTP_STATUS } from "@/constants/enum";
import { GENERIC_MESSAGES } from "@/messages";
import { AppError } from "./errors";
import { fail } from "./response";

type Handler<Context> = (request: Request, context: Context) => Promise<Response> | Response;

/** Wraps a route so every thrown error becomes the same response shape. */
export function withHandler<Context = unknown>(handler: Handler<Context>): Handler<Context> {
  return async (request, context) => {
    try {
      return await handler(request, context);
    } catch (error) {
      if (error instanceof AppError) {
        const { code, message, fields } = error;
        return fail({ code, message, fields }, error.status);
      }
      // Only the name and message: request bodies and personal data stay out of logs.
      console.error(error instanceof Error ? `${error.name}: ${error.message}` : "Unknown error");
      return fail(
        { code: ERROR_CODES.internal, message: GENERIC_MESSAGES.internalError },
        HTTP_STATUS.internal,
      );
    }
  };
}
