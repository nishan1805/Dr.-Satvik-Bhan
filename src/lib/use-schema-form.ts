"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, type DefaultValues, type FieldValues, type Resolver } from "react-hook-form";
import type { z } from "zod";
import { applyFieldErrors } from "@/lib/utils";
import type { ApiResponse, ApiSuccess } from "@/types";

/** A form that checks its values with the server's schema, saves and shows field errors. */
export function useSchemaForm<Values extends FieldValues>(options: {
  schema: z.ZodType;
  defaultValues: DefaultValues<Values>;
  action: {
    run: (request: () => Promise<ApiResponse<unknown>>) => Promise<ApiResponse<unknown>>;
    isPending: boolean;
    errorMessage?: string;
  };
  save: (values: Values) => Promise<ApiResponse<unknown>>;
}) {
  // `raw` keeps what was typed; the server applies the same schema to it.
  const resolver = zodResolver(options.schema as z.ZodType<Values, Values>, undefined, {
    raw: true,
  }) as unknown as Resolver<Values>;
  const form = useForm<Values>({ resolver, defaultValues: options.defaultValues });
  const { action } = options;
  const submit = (onSaved: (result: ApiSuccess<unknown>) => void) =>
    form.handleSubmit(async (values) => {
      const result = await action.run(() => options.save(values));
      if (result.ok) return onSaved(result);
      applyFieldErrors(form.setError, result.error.fields);
    })();
  return { form, submit, isSaving: action.isPending, errorMessage: action.errorMessage };
}
