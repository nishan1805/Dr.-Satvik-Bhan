import { ERROR_CODES } from "@/constants/enum";
import { AUTH_ALERT_TITLES } from "@/messages";
import type { ApiError } from "@/types";

const TITLES: Partial<Record<string, string>> = {
  [ERROR_CODES.invalidCredentials]: AUTH_ALERT_TITLES.invalid,
  [ERROR_CODES.network]: AUTH_ALERT_TITLES.network,
  [ERROR_CODES.rateLimited]: AUTH_ALERT_TITLES.rateLimited,
};

/** The alert for a failed API call: the heading by error code, the text from the response. */
export function toAlert({ message, error }: ApiError) {
  return {
    tone: error.code === ERROR_CODES.rateLimited ? ("warning" as const) : ("error" as const),
    title: TITLES[error.code] ?? AUTH_ALERT_TITLES.failed,
    body: message,
  };
}
