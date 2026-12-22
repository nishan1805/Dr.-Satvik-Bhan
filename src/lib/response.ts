import type { ApiError, ApiSuccess } from "@/types";
import { NextResponse } from "next/server";
import { HTTP_STATUS } from "@/constants";

/** Returns the standard success envelope. */
export function ok<T>(data: T): NextResponse {
  const body: ApiSuccess<T> = { ok: true, data };
  return NextResponse.json(body, { status: HTTP_STATUS.ok });
}

/** Returns the standard error envelope with the given status. */
export function fail(error: ApiError["error"], status: number): NextResponse {
  const body: ApiError = { ok: false, error };
  return NextResponse.json(body, { status });
}
