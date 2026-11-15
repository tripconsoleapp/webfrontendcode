/** Shared by all three Add Listing forms (vehicle/hotel/restaurant) so
 *  "required", "positive number", and "PIN code" aren't each redefined
 *  three times with three slightly different behaviors. */

export function requireText(value: string, fieldLabel: string): string | undefined {
  return value.trim() ? undefined : `${fieldLabel} is required.`;
}

/** Parses a required numeric field from raw input text. Rejects empty,
 *  non-numeric, negative, and (unless `allowZero`) zero values — Task 6
 *  explicitly calls out preventing negative prices and invalid
 *  capacities, so this is the one place that rule lives. */
export function requirePositiveNumber(raw: string, fieldLabel: string, options?: { allowZero?: boolean }): string | undefined {
  if (!raw.trim()) return `${fieldLabel} is required.`;
  const value = Number(raw);
  if (Number.isNaN(value)) return `${fieldLabel} must be a number.`;
  if (value < 0) return `${fieldLabel} cannot be negative.`;
  if (value === 0 && !options?.allowZero) return `${fieldLabel} must be greater than 0.`;
  return undefined;
}

/** Same rules as `requirePositiveNumber`, but an empty value is valid
 *  (for the "if applicable" pricing fields — per-km price, driver
 *  allowance, extra-person charge — which are optional, but still can't
 *  be negative if the operator does fill them in). */
export function optionalNonNegativeNumber(raw: string, fieldLabel: string): string | undefined {
  if (!raw.trim()) return undefined;
  const value = Number(raw);
  if (Number.isNaN(value)) return `${fieldLabel} must be a number.`;
  if (value < 0) return `${fieldLabel} cannot be negative.`;
  return undefined;
}

const PIN_RE = /^\d{6}$/;

export function requirePinCode(raw: string): string | undefined {
  if (!raw.trim()) return "PIN code is required.";
  return PIN_RE.test(raw) ? undefined : "Enter a valid 6-digit PIN code.";
}

/** Reads a numeric form field as a number for submission, after
 *  validation has already confirmed it's valid — `fallback` only matters
 *  for optional fields where an empty string is a legitimate "not set". */
export function toNumberOrUndefined(raw: string): number | undefined {
  return raw.trim() ? Number(raw) : undefined;
}
