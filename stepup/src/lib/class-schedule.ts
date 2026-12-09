/**
 * Turning "Tuesdays at 7pm, every week" into dated sessions.
 *
 * Dates are worked out as calendar dates in the class's own zone and only
 * then turned into instants, so a weekly 7pm class stays at 7pm across a
 * daylight-saving change, the same rule the existing series code follows.
 */
import {
  addDaysToDateString,
  dateKeyInTimeZone,
  dayOfWeekInTimeZone,
  zonedDateTimeToUtc,
} from "@/lib/time";
import { DAYS, HORIZON_WEEKS, type DayId, type RepeatId } from "@/lib/class-form";

/**
 * The first date the class happens on: the next `day` from now, in the
 * class's zone. Today counts if the start time is still ahead.
 */
export function firstSessionDate(
  now: Date,
  day: DayId,
  time: string,
  timeZone: string,
): string {
  const target = DAYS.find((d) => d.id === day)!.dow;
  const today = dateKeyInTimeZone(now, timeZone);
  const add = (target - dayOfWeekInTimeZone(now, timeZone) + 7) % 7;
  let date = addDaysToDateString(today, add);
  if (zonedDateTimeToUtc(date, time, timeZone).getTime() <= now.getTime()) {
    date = addDaysToDateString(date, 7);
  }
  return date;
}

/** Every date in the scheduling horizon, starting with `first`. */
export function sessionDates(first: string, repeat: RepeatId): string[] {
  if (repeat === "once") return [first];
  const step = repeat === "weekly" ? 7 : 14;
  const count = Math.ceil((HORIZON_WEEKS * 7) / step);
  return Array.from({ length: count }, (_, i) => addDaysToDateString(first, i * step));
}

/**
 * When a timetable runs, as dates in the studio's zone ("yyyy-MM-dd"): a
 * term, say. Classes in it are scheduled from `from` (or today, if that's
 * later) through `until`, instead of the usual weeks ahead.
 */
export type RunWindow = { from: string; until: string };

/** The longest a run window may be. A year of weekly classes is plenty. */
export const MAX_WINDOW_DAYS = 371;

const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;

/** What's wrong with a run window, or null. */
export function windowProblem(w: RunWindow, today: string): string | null {
  if (!DATE_KEY.test(w.from) || !DATE_KEY.test(w.until)) return "Pick the dates the timetable runs from and until.";
  if (w.until < w.from) return "The end date is before the start date.";
  if (w.until < today) return "That timetable has already finished. Pick dates that haven't passed.";
  const days = (Date.parse(`${w.until}T00:00:00Z`) - Date.parse(`${w.from}T00:00:00Z`)) / 86_400_000;
  if (days > MAX_WINDOW_DAYS) return "Keep it to a year or less.";
  return null;
}

export function sessionStarts(
  now: Date,
  day: DayId,
  time: string,
  repeat: RepeatId,
  timeZone: string,
  window?: RunWindow | null,
): Date[] {
  if (!window) {
    const first = firstSessionDate(now, day, time, timeZone);
    return sessionDates(first, repeat).map((d) => zonedDateTimeToUtc(d, time, timeZone));
  }
  // From the window's first day, or now if the window has already begun.
  const today = dateKeyInTimeZone(now, timeZone);
  const from = window.from > today ? zonedDateTimeToUtc(window.from, "00:00", timeZone) : now;
  const first = firstSessionDate(from, day, time, timeZone);
  if (first > window.until) return [];
  if (repeat === "once") return [zonedDateTimeToUtc(first, time, timeZone)];
  const step = repeat === "weekly" ? 7 : 14;
  const dates: string[] = [];
  for (let d = first; d <= window.until && dates.length < 60; d = addDaysToDateString(d, step)) dates.push(d);
  return dates.map((d) => zonedDateTimeToUtc(d, time, timeZone));
}
