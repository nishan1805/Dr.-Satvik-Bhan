/**
 * Characters a new password must contain. Matches Supabase's
 * "lower_upper_letters_digits_symbols" requirement, so both accept the same passwords.
 */
export const PASSWORD_RULES = {
  lowercase: /[a-z]/,
  uppercase: /[A-Z]/,
  digit: /[0-9]/,
  special: /[!@#$%^&*()_+\-=[\]{};'\\:"|<>?,./`~]/,
} as const;

/** Splits a name into words. */
export const WHITESPACE_RUN = /\s+/;
