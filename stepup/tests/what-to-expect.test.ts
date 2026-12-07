import { describe, expect, it } from "vitest";
import {
  BRING_NOTHING,
  addBringItem,
  bringSentence,
  bringSuggestions,
  bringToShow,
  checkBring,
} from "@/lib/bring";
import { directionsUrl, doorNoteFor, levelMeter, seatDots, ticketParts } from "@/lib/what-to-expect";
import { formatClassWhenLong, zonedDateTimeToUtc } from "@/lib/time";

describe("what to bring", () => {
  it("offers the style's own items first, then the common ones, minus the list", () => {
    const s = bringSuggestions("Heels", ["Water bottle"]);
    expect(s.slice(0, 3).map((x) => x.label)).toEqual(["Heels you can dance in", "Sneakers if you don’t have heels yet", "Knee pads"]);
    expect(s.slice(0, 3).every((x) => x.forStyle)).toBe(true);
    expect(s.some((x) => x.label === "Water bottle")).toBe(false);
    expect(bringSuggestions("", [])[0]).toEqual({ label: "Clothes you can move in", forStyle: false });
    // Salsa's "Clothes you can move in" isn't offered twice.
    const ballroom = bringSuggestions("Ballroom", []).map((x) => x.label);
    expect(ballroom.filter((x) => x === "Clothes you can move in")).toHaveLength(1);
  });

  it("adds trimmed items once each, up to six", () => {
    let list: string[] = [];
    for (const x of ["  Water   bottle ", "water bottle", "A", "B", "C", "D", "E", "F"]) list = addBringItem(list, x);
    expect(list).toEqual(["Water bottle", "A", "B", "C", "D", "E"]);
    expect(addBringItem([], "x".repeat(80))[0]).toHaveLength(60);
  });

  it("lets Nothing special needed replace the list, and be replaced", () => {
    expect(addBringItem(["Water bottle"], BRING_NOTHING)).toEqual([BRING_NOTHING]);
    expect(addBringItem([BRING_NOTHING], "Knee pads")).toEqual(["Knee pads"]);
  });

  it("refuses a list over the limits on the server, rather than cutting it", () => {
    expect(checkBring(["A", "B", "C", "D", "E", "F", "G"])).toEqual({ ok: false, error: "List up to 6 things to bring." });
    expect(checkBring(["x".repeat(61)])).toMatchObject({ ok: false });
    expect(checkBring([" Water bottle ", "water bottle", "", 7])).toEqual({ ok: true, bring: ["Water bottle"] });
    expect(checkBring("not a list")).toEqual({ ok: true, bring: [] });
  });

  it("shows the defaults when a class has no list", () => {
    expect(bringToShow([])).toEqual({ items: ["Clothes you can move in", "Smooth-soled shoes or socks", "Water bottle"], defaulted: true });
    expect(bringToShow(["Knee pads"])).toEqual({ items: ["Knee pads"], defaulted: false });
    expect(bringSentence([BRING_NOTHING])).toBe("Nothing special needed. Come as you are.");
  });
});

describe("what to expect", () => {
  const start = zonedDateTimeToUtc("2026-12-12", "19:00", "Australia/Sydney");

  it("prints the ticket in the class's own zone", () => {
    expect(ticketParts(start, 75, "Australia/Sydney")).toEqual({
      weekday: "SAT",
      day: "12",
      month: "DEC",
      time: "7:00pm",
      span: "75 minutes · finishes 8:15pm",
      zone: "Sydney time",
    });
    expect(formatClassWhenLong(start, "Australia/Sydney")).toBe("Saturday 12 December 2026 at 7:00pm Sydney time");
  });

  it("draws a dot per spot, capped at 40", () => {
    expect(seatDots(8, 3)).toEqual({ left: 5, dots: [true, true, true, false, false, false, false, false] });
    const big = seatDots(80, 40);
    expect(big.left).toBe(40);
    expect(big.dots).toHaveLength(40);
    expect(big.dots.filter(Boolean)).toHaveLength(20);
    expect(seatDots(6, 9).left).toBe(0);
  });

  it("puts the level on the 5-bar scale", () => {
    expect(levelMeter("ABSOLUTE_BEGINNER")).toMatchObject({ index: 0, name: "Absolute beginner", label: "Level 1 of 5: Absolute beginner" });
    expect(levelMeter("IMPROVER").index).toBe(2);
    expect(levelMeter("ALL_LEVELS")).toMatchObject({ all: true, name: "All levels" });
    for (const l of ["ABSOLUTE_BEGINNER", "BEGINNER", "IMPROVER", "INTERMEDIATE", "ADVANCED", "ALL_LEVELS"]) {
      expect(levelMeter(l).blurb.length).toBeLessThanOrEqual(140);
    }
  });

  it("links directions and picks the right door note", () => {
    expect(directionsUrl("Level 1, 214 Crown St, Surry Hills")).toBe(
      "https://www.google.com/maps/search/?api=1&query=Level%201%2C%20214%20Crown%20St%2C%20Surry%20Hills",
    );
    const studio = { arrive: "Green door" };
    expect(doorNoteFor({ arrive: null, venueId: null, studio })).toBe("Green door");
    // At another venue, the studio's own door note would be wrong.
    expect(doorNoteFor({ arrive: null, venueId: "v1", studio })).toBeNull();
    expect(doorNoteFor({ arrive: "Side gate", venueId: null, studio })).toBe("Side gate");
  });
});
