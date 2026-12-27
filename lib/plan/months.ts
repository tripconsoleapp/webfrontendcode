const MONTH_LABELS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

export function monthLabel(month: number): string {
  return MONTH_LABELS[month - 1];
}

/** Every month, comma-separated — "Oct, Nov, Dec, Jan, Feb, Mar". */
export function monthsLabel(months: number[]): string {
  return months.map(monthLabel).join(", ");
}

/** First–last of the list as a range — "Oct – Mar" — rather than naming
 *  every month. Falls back to a single month, or "" when empty. */
export function monthRangeLabel(months: number[]): string {
  if (months.length === 0) return "";
  if (months.length === 1) return monthLabel(months[0]);
  return `${monthLabel(months[0])} – ${monthLabel(months[months.length - 1])}`;
}
