// Date reading shared by bank statements and tradebooks.

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

/** Day first, as Indian banks and brokers print it: 01/05/26, 1-5-2026, 01 May 2026. */
export const DATE = /\b(\d{1,2})[-/ ](\d{1,2}|[a-z]{3})[-/ ](\d{4}|\d{2})\b/i;
const ISO_DATE = /^\s*(\d{4})-(\d{2})-(\d{2})/;

/** The first date in the text as YYYY-MM-DD, or null if there is none or it doesn't exist. */
export function parseDate(text: string): string | null {
  const iso = text.match(ISO_DATE);
  const m = iso ? [iso[0], iso[3], iso[2], iso[1]] : text.match(DATE);
  if (!m) return null;
  const day = Number(m[1]);
  const month = /\d/.test(m[2]) ? Number(m[2]) : MONTHS.indexOf(m[2].toLowerCase()) + 1;
  const year = Number(m[3]) + (m[3].length === 2 ? 2000 : 0);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return date.toISOString().slice(0, 10);
}
