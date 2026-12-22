import { API_V1_PATH } from "@/constants";
import type { ApiResponse } from "@/types";

/** Fetches a v1 endpoint on this same app and returns the standard envelope. */
export async function apiGet<T>(path: string): Promise<ApiResponse<T>> {
  const response = await fetch(`${API_V1_PATH}${path}`, {
    headers: { accept: "application/json" },
  });
  return (await response.json()) as ApiResponse<T>;
}
