// Small field rules that several form schemas are built from.
import { z } from "zod";
import { COURSE_LIMITS } from "@/constants";
import { COURSE_VALIDATION as MESSAGES } from "@/messages";

// A cleared form field sends "", which means "no value".
export const emptyToNull = (value: unknown) => (value === "" ? null : value);

export const optionalText = (max: number) =>
  z.preprocess(emptyToNull, z.string().trim().max(max, MESSAGES.tooLong(max)).nullable());

export const requiredText = (max: number, message: string) =>
  z.string().trim().min(1, message).max(max, MESSAGES.tooLong(max));

export const optionalChoice = <const Values extends readonly string[]>(values: Values) =>
  z.preprocess(emptyToNull, z.enum(values).nullable());

export const amount = (max: number, message: string) =>
  z.preprocess(emptyToNull, z.coerce.number(message).min(0, message).max(max, message).nullable());

export const fee = amount(COURSE_LIMITS.fee, MESSAGES.fee);

export const hasNoRepeats = (values: string[]) => new Set(values).size === values.length;

type Fees = { feeInr?: number | null; originalFeeInr?: number | null };

/** An original fee, when given, cannot be lower than the fee. */
export const isFeeOrderValid = ({ feeInr, originalFeeInr }: Fees) =>
  feeInr == null || originalFeeInr == null || originalFeeInr >= feeInr;
