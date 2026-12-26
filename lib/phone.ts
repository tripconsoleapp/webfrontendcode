/** Whether `value` can be dialled: an Indian mobile or landline (10 digits
 *  with the STD code, optionally after +91 or 0), or a number abroad
 *  written with its + country code. Spaces, hyphens and brackets are fine. */
export function isValidPhone(value: string): boolean {
  const v = value.replace(/[\s()-]/g, "");
  if (/^\+(?!91)[1-9]\d{7,14}$/.test(v)) return true;
  return /^(?:\+?91|0)?[1-9]\d{9}$/.test(v);
}
