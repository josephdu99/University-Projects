import { format, isToday, isTomorrow } from "date-fns";
import { fromZonedTime, toZonedTime, formatInTimeZone } from "date-fns-tz";

export const DEFAULT_TIMEZONE = "Australia/Sydney";

/**
 * Common IANA zones offered in the UI. Anything else can still be stored —
 * this is only the picker's shortlist.
 */
export const COMMON_TIMEZONES = [
  "Australia/Sydney",
  "Australia/Melbourne",
  "Australia/Brisbane",
  "Australia/Adelaide",
  "Australia/Perth",
  "Australia/Darwin",
  "Australia/Hobart",
  "Pacific/Auckland",
  "Asia/Singapore",
  "Asia/Tokyo",
  "Europe/London",
  "America/New_York",
  "America/Los_Angeles",
  "UTC",
] as const;

export function isValidTimeZone(tz: string) {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/**
 * Converts a wall-clock date + time as entered in `timeZone` into the absolute
 * UTC instant it refers to.
 *
 * This is the crux of correct scheduling: a studio owner in Sydney typing
 * "6:00pm" means 6pm *in Sydney*, which is a different instant depending on
 * daylight saving. Parsing the string with `new Date()` would instead
 * interpret it in the server's zone (UTC on Vercel), shifting every class by
 * hours.
 */
export function zonedDateTimeToUtc(
  date: string,
  time: string,
  timeZone: string
): Date {
  return fromZonedTime(`${date}T${time}`, timeZone);
}

/** The wall-clock hour (0-23) an instant falls on in the given zone. */
export function hourInTimeZone(instant: Date, timeZone: string): number {
  return Number(formatInTimeZone(instant, timeZone, "H"));
}

/** ISO date ("yyyy-MM-dd") an instant falls on in the given zone. */
export function dateKeyInTimeZone(instant: Date, timeZone: string): string {
  return formatInTimeZone(instant, timeZone, "yyyy-MM-dd");
}

/** Short zone label for display, e.g. "AEDT". */
export function timeZoneAbbreviation(instant: Date, timeZone: string): string {
  return formatInTimeZone(instant, timeZone, "zzz");
}

/**
 * Human-friendly class time, rendered in `timeZone`.
 * e.g. "Today · 6:00pm", "Tomorrow · 9:30am", "Sat 25 Jul · 7:00pm"
 */
export function formatClassWhen(instant: Date, timeZone: string): string {
  const time = formatInTimeZone(instant, timeZone, "h:mmaaa").toLowerCase();
  const zoned = toZonedTime(instant, timeZone);

  if (isToday(zoned)) return `Today · ${time}`;
  if (isTomorrow(zoned)) return `Tomorrow · ${time}`;
  return `${formatInTimeZone(instant, timeZone, "EEE d MMM")} · ${time}`;
}

/**
 * The pieces a date block needs — month, day and time as separate strings,
 * all resolved in the class's own zone rather than the viewer's.
 */
export function dateBlockParts(instant: Date, timeZone: string) {
  return {
    month: formatInTimeZone(instant, timeZone, "MMM").toUpperCase(),
    day: formatInTimeZone(instant, timeZone, "d"),
    time: formatInTimeZone(instant, timeZone, "h:mmaaa").toLowerCase(),
  };
}

/** The city a zone is named after: "Australia/Sydney" → "Sydney". */
export function zoneCity(timeZone: string): string {
  return (timeZone.split("/").pop() ?? timeZone).replace(/_/g, " ");
}

/**
 * Full date and time in the class's own zone, named by its city rather than
 * an offset: "Saturday 28 November 2026 at 7:00pm Sydney time".
 */
export function formatClassWhenLong(instant: Date, timeZone: string): string {
  return `${formatInTimeZone(instant, timeZone, "EEEE d MMMM yyyy 'at' h:mmaaa")} ${zoneCity(timeZone)} time`;
}

/**
 * Day and time without the zone — for places already rendering in the
 * viewer's own timezone, where naming it again is noise rather than
 * information. e.g. "Friday 4 September, 7:00pm".
 */
export function formatClassDayTime(instant: Date, timeZone: string): string {
  const day = formatInTimeZone(instant, timeZone, "EEEE d MMMM");
  const time = formatInTimeZone(instant, timeZone, "h:mmaaa").toLowerCase();
  return `${day}, ${time}`;
}

/** "yyyy-MM-dd" and "HH:mm" of an instant in a zone, for prefilling forms. */
export function toFormFields(instant: Date, timeZone: string) {
  return {
    date: formatInTimeZone(instant, timeZone, "yyyy-MM-dd"),
    time: formatInTimeZone(instant, timeZone, "HH:mm"),
  };
}

/**
 * Adds days to a plain "yyyy-MM-dd" date string without ever touching a
 * timezone. Doing this arithmetic on a Date risks shifting across a DST
 * boundary and landing on the wrong calendar day.
 */
export function addDaysToDateString(date: string, days: number): string {
  const [y, m, d] = date.split("-").map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d));
  utc.setUTCDate(utc.getUTCDate() + days);
  return utc.toISOString().slice(0, 10);
}

/**
 * The instants a calendar month starts and ends at, as measured in `timeZone`.
 *
 * The leaderboard resets on the 1st, and "the 1st" is a wall-clock date in the
 * dancer's own zone — not 1 January 00:00 UTC, which in Sydney is already
 * mid-morning on the 1st, and in Los Angeles is still 4pm on the 31st.
 * `end` is exclusive.
 */
export function monthBoundsInTimeZone(instant: Date, timeZone: string) {
  const year = Number(formatInTimeZone(instant, timeZone, "yyyy"));
  const month = Number(formatInTimeZone(instant, timeZone, "MM"));
  const pad = (n: number) => String(n).padStart(2, "0");

  const nextYear = month === 12 ? year + 1 : year;
  const nextMonth = month === 12 ? 1 : month + 1;

  return {
    start: fromZonedTime(`${year}-${pad(month)}-01T00:00:00`, timeZone),
    end: fromZonedTime(`${nextYear}-${pad(nextMonth)}-01T00:00:00`, timeZone),
  };
}

/** Day of week (0 = Sunday … 6 = Saturday) for an instant in a zone. */
export function dayOfWeekInTimeZone(instant: Date, timeZone: string): number {
  // date-fns "i" is ISO (1 = Monday … 7 = Sunday); normalise to 0 = Sunday.
  const iso = Number(formatInTimeZone(instant, timeZone, "i"));
  return iso % 7;
}

export function formatDuration(minutes: number) {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `${hours}h` : `${hours}h ${rest}m`;
}

export function formatMoney(cents: number, currency = "aud") {
  if (cents === 0) return "Free";
  return new Intl.NumberFormat("en-AU", {
    style: "currency",
    currency: currency.toUpperCase(),
  }).format(cents / 100);
}

/**
 * ISO week key ("2026-W30") for an instant in a zone. Streaks are counted in
 * the user's local weeks, not UTC weeks.
 */
export function isoWeekKeyInTimeZone(instant: Date, timeZone: string): string {
  const year = formatInTimeZone(instant, timeZone, "RRRR");
  const week = formatInTimeZone(instant, timeZone, "II");
  return `${year}-W${week}`;
}

/** Whole ISO weeks between two instants, measured in `timeZone`. */
export function isoWeeksBetween(
  earlier: Date,
  later: Date,
  timeZone: string
): number {
  const startOfIsoWeek = (instant: Date) => {
    const key = formatInTimeZone(instant, timeZone, "RRRR-II");
    const [y, w] = key.split("-").map(Number);
    // Thursday of ISO week 1 is always in the ISO year; anchor from there.
    const jan4 = fromZonedTime(`${y}-01-04T00:00:00`, timeZone);
    const jan4Dow = Number(formatInTimeZone(jan4, timeZone, "i")); // 1=Mon
    const week1Monday = new Date(jan4.getTime() - (jan4Dow - 1) * 86400000);
    return new Date(week1Monday.getTime() + (w - 1) * 7 * 86400000);
  };

  const a = startOfIsoWeek(earlier).getTime();
  const b = startOfIsoWeek(later).getTime();
  return Math.round((b - a) / (7 * 86400000));
}

export { format };
