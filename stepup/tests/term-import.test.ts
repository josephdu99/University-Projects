import { describe, expect, it } from "vitest";
import { sessionStarts, windowProblem } from "@/lib/class-schedule";
import { guessMapping, matchRow, matchStyle, musicForStyle, parseTable, rowsFromTable, type StudioContext } from "@/lib/schedule-import";
import { findSuburb, searchSuburbs } from "@/lib/suburbs";
import { bringSuggestions } from "@/lib/bring";
import { toFormFields } from "@/lib/time";

const TZ = "Australia/Sydney";
const local = (d: Date) => {
  const f = toFormFields(d, TZ);
  return `${f.date} ${f.time}`;
};
// Wednesday 9 December 2026, 5pm in Sydney.
const NOW = new Date("2026-12-09T06:00:00Z");
const TERM = { from: "2027-02-01", until: "2027-04-11" };

describe("timetable run windows", () => {
  it("schedules a weekly class only inside the term", () => {
    const starts = sessionStarts(NOW, "Tue", "18:30", "weekly", TZ, TERM);
    expect(local(starts[0])).toBe("2027-02-02 18:30");
    expect(local(starts[starts.length - 1])).toBe("2027-04-06 18:30");
    expect(starts).toHaveLength(10);
  });

  it("counts a class on the term's first day, and its last", () => {
    const mon = sessionStarts(NOW, "Mon", "17:00", "weekly", TZ, TERM);
    expect(local(mon[0])).toBe("2027-02-01 17:00");
    const sun = sessionStarts(NOW, "Sun", "14:00", "weekly", TZ, TERM);
    expect(local(sun[sun.length - 1])).toBe("2027-04-11 14:00");
  });

  it("keeps the local time across the April daylight-saving change", () => {
    const starts = sessionStarts(NOW, "Sun", "15:30", "weekly", TZ, TERM);
    expect(starts.map(local).every((s) => s.endsWith("15:30"))).toBe(true);
  });

  it("starts from today when the window has already begun", () => {
    const starts = sessionStarts(NOW, "Thu", "19:00", "weekly", TZ, { from: "2026-11-01", until: "2026-12-31" });
    expect(local(starts[0])).toBe("2026-12-10 19:00");
    expect(starts).toHaveLength(4);
  });

  it("fortnightly and one-off classes fit the window too", () => {
    expect(sessionStarts(NOW, "Sat", "09:00", "fortnightly", TZ, TERM)).toHaveLength(5);
    expect(sessionStarts(NOW, "Sat", "09:00", "once", TZ, TERM).map(local)).toEqual(["2027-02-06 09:00"]);
    expect(sessionStarts(NOW, "Sat", "09:00", "weekly", TZ, { from: "2027-02-01", until: "2027-02-04" })).toEqual([]);
  });

  it("without a window, it's the usual 12 weeks from now", () => {
    expect(sessionStarts(NOW, "Tue", "18:30", "weekly", TZ)).toHaveLength(12);
  });

  it("refuses windows that make no sense", () => {
    expect(windowProblem(TERM, "2026-12-09")).toBeNull();
    expect(windowProblem({ from: "2027-04-11", until: "2027-02-01" }, "2026-12-09")).toMatch(/before the start/);
    expect(windowProblem({ from: "2026-01-01", until: "2026-03-01" }, "2026-12-09")).toMatch(/already finished/);
    expect(windowProblem({ from: "2027-01-01", until: "2028-06-01" }, "2026-12-09")).toMatch(/a year or less/);
    expect(windowProblem({ from: "1 Feb", until: "2027-04-11" }, "2026-12-09")).toMatch(/Pick the dates/);
  });
});

describe("importing a studio's own timetable", () => {
  const ctx: StudioContext = {
    styles: ["Ballet", "Chinese Dance", "Stretch & Conditioning", "Jazz", "K-pop", "Hip Hop"],
    teachers: [{ id: "m1", name: "Lin Wei", wwccOk: false }],
    venues: [],
    levelNames: [],
    existing: [],
  };
  const sheet = [
    "Class\tStyle\tLevel\tDay\tStart\tEnd\tTeacher\tVenue\tPrice\tSpots\tRepeats",
    "Adult Chinese Dance\tChinese Dance\tBeginner\tTuesday\t18:30\t20:00\t\tStudio 3\tFree\t\tWeekly",
    "Adult Stretch & Conditioning\tStretch & Conditioning\tBeginner\tTuesday\t10:30\t11:30\t\tStudio 2\tFree\t\tWeekly",
    "Teen K-pop\tK-pop\t\tSunday\t12:30\t14:00\t\tStudio 3\tFree\t\tWeekly",
  ].join("\n");
  const table = parseTable(sheet);
  const rows = rowsFromTable(table, guessMapping(table[0])).map((r) => matchRow(r, ctx));

  it("knows the new styles and their music", () => {
    expect(rows.map((r) => r.style)).toEqual(["Chinese Dance", "Stretch & Conditioning", "K-pop"]);
    expect(matchStyle("", "Adult Chinese Dance – Fundamentals + Shenyun", [])).toBe("Chinese Dance");
    expect(musicForStyle("Chinese Dance")).toBe("classical");
    expect(bringSuggestions("Stretch & Conditioning", [])[0]).toEqual({ label: "Clothes you can stretch in", forStyle: true });
  });

  it("puts the only teacher down when the sheet names none, and flags it", () => {
    expect(rows[0].teacher).toBe("m1");
    expect(rows[0].check).toContain("teacher");
    expect(rows[0].notes.join(" ")).toMatch(/down to Lin Wei/);
  });

  it("takes rooms as rooms, Free as a trial price, and teens as kids", () => {
    expect(rows[0].room).toBe("Studio 3");
    expect(rows[0].price).toBe("0");
    expect(rows[2].kids).toBe(true);
    expect(rows[2].include).toBe(false);
  });

  it("knows Macquarie Park", () => {
    expect(findSuburb("Macquarie Park")).toMatchObject({ postcode: "2113", area: "Northern Suburbs" });
    expect(searchSuburbs("2113").map((x) => x.name)).toContain("Macquarie Park");
  });
});
