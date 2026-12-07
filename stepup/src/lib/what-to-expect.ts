/**
 * What the class page's "What to expect" section shows (flow v6.5), worked
 * out from the class record. Pure, so it can be tested without a page:
 * times in the class's own zone, the seat dots, the level meter and the
 * directions link.
 */
import { formatInTimeZone } from "date-fns-tz";
import { zoneCity } from "@/lib/time";
import { LEVEL_SCALE } from "@/lib/levels";

const clock = (d: Date, tz: string) => formatInTimeZone(d, tz, "h:mmaaa").toLowerCase();

/** The ticket: a date stub, then start, length and finish, in the class's zone. */
export function ticketParts(start: Date, durationMin: number, timezone: string) {
  const end = new Date(start.getTime() + durationMin * 60_000);
  return {
    weekday: formatInTimeZone(start, timezone, "EEE").toUpperCase(),
    day: formatInTimeZone(start, timezone, "d"),
    month: formatInTimeZone(start, timezone, "MMM").toUpperCase(),
    time: clock(start, timezone),
    span: `${durationMin} minutes · finishes ${clock(end, timezone)}`,
    zone: `${zoneCity(timezone)} time`,
  };
}

export const MAX_SEAT_DOTS = 40;

/** Spots left, and a dot per spot (true = booked), capped at 40 dots. */
export function seatDots(spots: number, booked: number): { left: number; dots: boolean[] } {
  const cap = Math.max(0, spots);
  const taken = Math.min(Math.max(0, booked), cap);
  const shown = Math.min(cap, MAX_SEAT_DOTS);
  // With more than 40 spots, the dots are a scale model of the room.
  const filled = cap > MAX_SEAT_DOTS ? Math.round((taken / cap) * shown) : taken;
  return { left: cap - taken, dots: Array.from({ length: shown }, (_, i) => i < filled) };
}

const BLURB: Record<string, string> = {
  ABSOLUTE_BEGINNER: "Pitched at people who have never danced before.",
  BEGINNER: "For people new to this style. No experience needed.",
  IMPROVER: "For people who know the basics and want to build on them.",
  INTERMEDIATE: "For dancers comfortable with the basics who want more.",
  ADVANCED: "For experienced dancers. Quick and technical.",
  ALL_LEVELS: "Open to all levels, so beginners are expected.",
};

/**
 * The 5-bar meter on the shared level scale. "All levels" isn't one point on
 * it, so it lights the whole scale (`all`) rather than pretending to be one.
 */
export function levelMeter(level: string): { index: number; all: boolean; name: string; blurb: string; label: string } {
  if (level === "ALL_LEVELS") {
    return { index: LEVEL_SCALE.length - 1, all: true, name: "All levels", blurb: BLURB.ALL_LEVELS, label: "All levels: from never danced to advanced" };
  }
  const i = LEVEL_SCALE.findIndex((l) => l.id === level);
  const index = i < 0 ? 0 : i;
  const name = LEVEL_SCALE[index].label;
  return { index, all: false, name, blurb: BLURB[LEVEL_SCALE[index].id], label: `Level ${index + 1} of ${LEVEL_SCALE.length}: ${name}` };
}

/** Google Maps directions to an address. */
export function directionsUrl(address: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
}

/**
 * The door note for where the class actually is: the class's own, or the
 * studio's when the class is at the studio's address. A studio's note would
 * be wrong at a hall across town.
 */
export function doorNoteFor(c: { arrive: string | null; venueId: string | null; studio: { arrive: string | null } | null }): string | null {
  return c.arrive?.trim() || (c.venueId ? null : c.studio?.arrive?.trim() || null);
}
