import { NextResponse } from "next/server";
import { HTTP_STATUS } from "@/constants/enum";
import type { ApiError, ApiFieldErrors, ApiListSuccess, ApiSuccess } from "@/types";

/** Returns the standard success envelope. */
export function ok<T>(data: T, message: string): NextResponse {
  const body: ApiSuccess<T> = { ok: true, message, data };
  return NextResponse.json(body, { status: HTTP_STATUS.ok });
}

/** Returns a success envelope for one page of a list. */
export function okList<T>(
  data: T[],
  meta: ApiListSuccess<T>["meta"],
  message: string,
): NextResponse {
  const body: ApiListSuccess<T> = { ok: true, message, data, meta };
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

/** A CSV file the browser downloads. */
export function csvFile(fileName: string, content: string): Response {
  return new Response(content, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="${fileName}"`,
      "cache-control": "no-store",
    },
  });
}
