import { NextResponse } from "next/server";
import { HTTP_STATUS } from "@/constants/enum";
import type { ApiError, ApiFieldErrors, ApiSuccess } from "@/types";

/** Returns the standard success envelope. */
export function ok<T>(data: T, message: string): NextResponse {
  const body: ApiSuccess<T> = { ok: true, message, data };
  return NextResponse.json(body, { status: HTTP_STATUS.ok });
}

/** Returns the standard error envelope with the given status. */
export function fail(
  failure: { code: string; message: string; fields?: ApiFieldErrors },
  status: number,
): NextResponse {
  const { code, message, fields } = failure;
  const body: ApiError = { ok: false, message, error: { code, fields } };
  return NextResponse.json(body, { status });
}
