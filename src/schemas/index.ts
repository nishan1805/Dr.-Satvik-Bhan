import { z } from "zod";
import {
  DEFAULT_PAGE_SIZE,
  FIRST_PAGE_NUMBER,
  MAX_PAGE_SIZE,
  MIN_PAGE_SIZE,
  PASSWORD_LENGTH,
} from "@/constants";
import { ADMIN_ROLES } from "@/constants/enum";
import { PASSWORD_RULES } from "@/constants/regex";
import { VALIDATION_MESSAGES } from "@/messages";

/** Query schema shared by every paginated list endpoint. */
export const paginationSchema = z.object({
  page: z.coerce.number().int().min(FIRST_PAGE_NUMBER).default(FIRST_PAGE_NUMBER),
  pageSize: z.coerce
    .number()
    .int()
    .min(MIN_PAGE_SIZE)
    .max(MAX_PAGE_SIZE)
    .default(DEFAULT_PAGE_SIZE),
});

/** Validated input for a paginated list request. */
export type PaginationInput = z.infer<typeof paginationSchema>;

/** Response schema for the health probe. */
export const healthResponseSchema = z.object({
  status: z.literal("ok"),
  time: z.string().datetime(),
});

/** Response type for the health probe. */
export type HealthResponse = z.infer<typeof healthResponseSchema>;

const emailSchema = z.string().trim().toLowerCase().pipe(z.email(VALIDATION_MESSAGES.email));

const requiredPasswordSchema = z
  .string()
  .min(1, VALIDATION_MESSAGES.passwordRequired)
  .max(PASSWORD_LENGTH.max, VALIDATION_MESSAGES.passwordLong);

const newPasswordSchema = z
  .string()
  .min(PASSWORD_LENGTH.min, VALIDATION_MESSAGES.passwordShort)
  .max(PASSWORD_LENGTH.max, VALIDATION_MESSAGES.passwordLong)
  .regex(PASSWORD_RULES.lowercase, VALIDATION_MESSAGES.passwordLowercase)
  .regex(PASSWORD_RULES.uppercase, VALIDATION_MESSAGES.passwordUppercase)
  .regex(PASSWORD_RULES.digit, VALIDATION_MESSAGES.passwordDigit)
  .regex(PASSWORD_RULES.special, VALIDATION_MESSAGES.passwordSpecial);

const passwordsMatch = (value: { password: string; confirmPassword: string }) =>
  value.password === value.confirmPassword;

const mismatch = { message: VALIDATION_MESSAGES.passwordMismatch, path: ["confirmPassword"] };

/** Sign-in form and request body. */
export const loginSchema = z.object({ email: emailSchema, password: requiredPasswordSchema });
export type LoginInput = z.infer<typeof loginSchema>;

/** Forgot-password form and request body. */
export const forgotPasswordSchema = z.object({ email: emailSchema });
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;

const newPasswordFields = z.object({ password: newPasswordSchema, confirmPassword: z.string() });

/** Reset-password form. */
export const resetFormSchema = newPasswordFields.refine(passwordsMatch, mismatch);
export type ResetFormInput = z.infer<typeof resetFormSchema>;

/** Reset-password request body: the form plus the token from the mail. */
export const resetPasswordSchema = newPasswordFields
  .extend({ tokenHash: z.string().min(1) })
  .refine(passwordsMatch, mismatch);
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

/** Change-password form and request body. */
export const changePasswordSchema = newPasswordFields
  .extend({ currentPassword: requiredPasswordSchema })
  .refine(passwordsMatch, mismatch)
  .refine((value) => value.password !== value.currentPassword, {
    message: VALIDATION_MESSAGES.passwordUnchanged,
    path: ["password"],
  });
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

/** Row read from `admin_profiles`, checked because generated DB types do not exist yet. */
export const adminProfileRowSchema = z.object({
  full_name: z.string(),
  role: z.enum(ADMIN_ROLES),
  is_active: z.boolean(),
});
export type AdminProfileRow = z.infer<typeof adminProfileRowSchema>;

/** The signed-in admin as the app sees them. */
export const sessionAdminSchema = z.object({
  id: z.string(),
  email: z.string(),
  fullName: z.string(),
  role: z.enum(ADMIN_ROLES),
});
export type SessionAdmin = z.infer<typeof sessionAdminSchema>;
