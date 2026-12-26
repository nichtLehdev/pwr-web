import { describe, expect, it } from "@jest/globals";
import {
  challengeEnd,
  challengePercent,
  displayCode,
  lastDay,
  normalizeCode,
  type ChallengeView,
} from "../choir-challenge";
import { berlinParts } from "@/lib/berlin-time";

const day = (date: Date) => {
  const { year, month, day } = berlinParts(date);
  return `${Number(year)}-${Number(month)}-${Number(day)}`;
};

const view = (change: Partial<ChallengeView>): ChallengeView => ({
  id: "c",
  code: "ABC234",
  name: "Chor",
  goalXp: null,
  xp: 0,
  members: 0,
  chorales: [],
  endsAt: "2027-01-04T00:00:00Z",
  over: false,
  isOwner: false,
  joined: false,
  myXp: 0,
  ...change,
});

describe("Code", () => {
  it("verzeiht Schreibweisen", () => {
    expect(normalizeCode(" k7m-4px ")).toBe("K7M4PX");
    expect(normalizeCode(displayCode("K7M4PX"))).toBe("K7M4PX");
  });
});

describe("Ende", () => {
  it("ist die Nacht nach dem Sonntag", () => {
    const saturday = new Date("2026-12-26T12:00:00+01:00");
    expect(day(lastDay(challengeEnd(saturday, 1)))).toBe("2026-12-27");
    expect(day(lastDay(challengeEnd(saturday, 2)))).toBe("2027-1-3");
  });

  it("lässt sonntags noch eine Woche Zeit", () => {
    const sunday = new Date("2026-12-27T12:00:00+01:00");
    expect(day(lastDay(challengeEnd(sunday, 1)))).toBe("2027-1-3");
  });

  it("übersteht die Zeitumstellung", () => {
    const march = new Date("2027-03-24T12:00:00+01:00");
    const end = challengeEnd(march, 1);
    expect(end.toISOString()).toBe("2027-03-28T22:00:00.000Z");
    expect(day(lastDay(end))).toBe("2027-3-28");
  });
});

describe("Fortschritt", () => {
  it("zählt XP bis höchstens 100 Prozent", () => {
    expect(challengePercent(view({ goalXp: 500, xp: 125 }))).toBe(25);
    expect(challengePercent(view({ goalXp: 500, xp: 900 }))).toBe(100);
  });

  it("zählt erkannte Choräle über alle", () => {
    const chorales = [
      { id: "a", known: 2, knownByMe: true },
      { id: "b", known: 1, knownByMe: false },
    ];
    expect(challengePercent(view({ members: 2, chorales }))).toBe(75);
    expect(challengePercent(view({ members: 0, chorales: [] }))).toBe(0);
  });
});
