import { ERROR_CODES, HTTP_STATUS } from "@/constants/enum";
import { fail } from "@/lib/response";
import { GENERIC_MESSAGES } from "@/messages";

/** Unknown API addresses get the standard envelope instead of the HTML 404 page. */
function notFound() {
  const failure = { code: ERROR_CODES.notFound, message: GENERIC_MESSAGES.notFound };
  return fail(failure, HTTP_STATUS.notFound);
}

export {
  notFound as DELETE,
  notFound as GET,
  notFound as PATCH,
  notFound as POST,
  notFound as PUT,
};
