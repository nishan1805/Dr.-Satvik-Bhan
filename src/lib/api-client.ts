import { FORM_REQUEST_HEADER, FORM_REQUEST_VALUE } from "@/constants";
import { API_V1_PATH } from "@/constants/paths";
import { ERROR_CODES } from "@/constants/enum";
import { GENERIC_MESSAGES } from "@/messages";
import type { ApiError, ApiListSuccess, ApiResponse } from "@/types";

/** For failures where the server could not send its own envelope. */
const localFailure = (code: string, message: string): ApiError => ({
  ok: false,
  message,
  error: { code },
});

async function send<T>(path: string, init: RequestInit): Promise<ApiResponse<T>> {
  let response: Response;
  try {
    response = await fetch(`${API_V1_PATH}${path}`, init);
  } catch {
    return localFailure(ERROR_CODES.network, GENERIC_MESSAGES.networkError);
  }
  try {
    return (await response.json()) as ApiResponse<T>;
  } catch {
    // Something in front of the app answered, for example a gateway error page.
    return localFailure(ERROR_CODES.internal, GENERIC_MESSAGES.internalError);
  }
}

/** Fetches a v1 endpoint on this same app and returns the standard envelope. */
export function apiGet<T>(path: string): Promise<ApiResponse<T>> {
  return send<T>(path, { headers: { accept: "application/json" } });
}

/** Fetches one page of a list, with its `meta`. */
export async function apiGetList<T>(path: string): Promise<ApiListSuccess<T> | ApiError> {
  return (await apiGet<T[]>(path)) as ApiListSuccess<T> | ApiError;
}

const sendJson = <T>(method: string, path: string, body: unknown) =>
  send<T>(path, {
    method,
    headers: { accept: "application/json", "content-type": "application/json" },
    body: JSON.stringify(body),
  });

/** Posts JSON to a v1 endpoint and returns the standard envelope. */
export function apiPost<T>(path: string, body: unknown = {}): Promise<ApiResponse<T>> {
  return sendJson<T>("POST", path, body);
}

/** Changes part of a resource. */
export function apiPatch<T>(path: string, body: unknown): Promise<ApiResponse<T>> {
  return sendJson<T>("PATCH", path, body);
}

/** Replaces a resource. */
export function apiPut<T>(path: string, body: unknown): Promise<ApiResponse<T>> {
  return sendJson<T>("PUT", path, body);
}

/** Deletes what the body names. */
export function apiDelete<T>(path: string, body: unknown): Promise<ApiResponse<T>> {
  return sendJson<T>("DELETE", path, body);
}

/** Sends a form with files; the browser writes the content type itself. */
export function apiSendForm<T>(
  method: "POST" | "PATCH",
  path: string,
  body: FormData,
): Promise<ApiResponse<T>> {
  const headers = { accept: "application/json", [FORM_REQUEST_HEADER]: FORM_REQUEST_VALUE };
  return send<T>(path, { method, headers, body });
}

/** Sends one file straight to a one-time storage address. False when it did not arrive. */
export async function apiUploadFile(url: string, file: File): Promise<boolean> {
  const headers = { "content-type": file.type };
  return fetch(url, { method: "PUT", headers, body: file }).then(
    (response) => response.ok,
    () => false,
  );
}
