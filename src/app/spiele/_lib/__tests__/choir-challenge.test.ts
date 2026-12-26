import { describe, expect, it } from "@jest/globals";
import {
  challengeEnd,
  displayCode,
  lastDay,
  normalizeCode,
  shortTable,
} from "../choir-challenge";
import { berlinParts } from "@/lib/berlin-time";

const day = (date: Date) => {
  const { year, month, day } = berlinParts(date);
  return `${Number(year)}-${Number(month)}-${Number(day)}`;
};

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

describe("Tabelle", () => {
  it("zeigt die Spitze und die eigene Zeile", () => {
    const table = [1, 2, 3, 4].map((place) => ({
      key: String(place),
      name: "Kühner Bass",
      color: "gold",
      xp: 10 - place,
      place,
      isMe: place === 4,
    }));
    expect(shortTable(table, 2).map((p) => p.place)).toEqual([1, 2, 4]);
    expect(shortTable(table, 4)).toHaveLength(4);
  });
});
