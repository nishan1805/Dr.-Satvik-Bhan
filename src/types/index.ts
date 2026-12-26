/** Success envelope returned by every v1 endpoint. */
export type ApiSuccess<T> = { ok: true; message: string; data: T };

/** Field name to the sentence shown under that field. */
export type ApiFieldErrors = Record<string, string>;

/** Error envelope returned by every v1 endpoint. */
export type ApiError = {
  ok: false;
  message: string;
  error: { code: string; fields?: ApiFieldErrors };
};

/** Success envelope that also carries list pagination metadata. */
export type ApiListSuccess<T> = ApiSuccess<T[]> & {
  meta: { page: number; pageSize: number; total: number };
};

/** The complete set of shapes a v1 endpoint may return. */
export type ApiResponse<T> = ApiSuccess<T> | ApiError;
