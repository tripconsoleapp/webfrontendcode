/** Shared text-formatting helpers for the /plan module. */

/** `plural(1, "place")` -> "1 place", `plural(3, "place")` -> "3 places". */
export function plural(n: number, singular: string, pluralWord: string = `${singular}s`): string {
  return `${n} ${n === 1 ? singular : pluralWord}`;
}

const WEEKDAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH_LABELS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

/** "2026-01-10" -> "Sat 10 Jan". */
export function formatShortDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00`);
  return `${WEEKDAY_LABELS[d.getDay()]} ${d.getDate()} ${MONTH_LABELS[d.getMonth()]}`;
}

/** "14:00" -> "2:00 PM". Returns the input unchanged if it isn't HH:MM. */
export function formatClockTime(hhmm: string): string {
  const match = /^(\d{1,2}):(\d{2})$/.exec(hhmm);
  if (!match) return hhmm;
  const hour24 = Number(match[1]);
  const minute = match[2];
  const period = hour24 >= 12 ? "PM" : "AM";
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${hour12}:${minute} ${period}`;
}

/** "Check-in Sat 10 Jan after 2:00 PM, check-out Sun 11 Jan by 11:00 AM." */
export function checkInOutLabel(
  checkInDate: string | null,
  checkInTime: string,
  checkOutDate: string | null,
  checkOutTime: string
): string {
  const inPart = checkInDate ? `Check-in ${formatShortDate(checkInDate)} after ${formatClockTime(checkInTime)}` : `Check-in after ${formatClockTime(checkInTime)}`;
  const outPart = checkOutDate ? `check-out ${formatShortDate(checkOutDate)} by ${formatClockTime(checkOutTime)}` : `check-out by ${formatClockTime(checkOutTime)}`;
  return `${inPart}, ${outPart}.`;
}
