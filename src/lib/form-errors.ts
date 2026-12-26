import type { FieldValues, Path, UseFormSetError } from "react-hook-form";
import type { ApiFieldErrors } from "@/types";

/** Puts the API's field messages under the matching form fields. */
export function applyFieldErrors<T extends FieldValues>(
  setError: UseFormSetError<T>,
  fields: ApiFieldErrors = {},
): void {
  Object.entries(fields).forEach(([name, message]) => setError(name as Path<T>, { message }));
}
