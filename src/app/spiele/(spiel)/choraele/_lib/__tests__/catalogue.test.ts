import { describe, expect, it } from "@jest/globals";
import {
  CATALOGUE,
  EXTRA_COUNT,
  HYMNAL_COUNT,
  openingBars,
  sameOpening,
} from "../catalogue";
import { barBeats, beatsPerBar } from "../parse-melody";
import type { Chorale } from "../types";

const byId = (id: string): Chorale => CATALOGUE.find((s) => s.id === id)!;

describe("Melodien", () => {
  it("enthält 50 EG-Lieder und 38 ohne Nummer, alle eindeutig", () => {
    expect(HYMNAL_COUNT).toBe(50);
    expect(EXTRA_COUNT).toBe(38);
    expect(new Set(CATALOGUE.map((s) => s.id)).size).toBe(CATALOGUE.length);
    expect(new Set(CATALOGUE.map((s) => s.title)).size).toBe(CATALOGUE.length);
  });

  it.each(CATALOGUE.map((s) => [s.id, s] as const))(
    "%s hat keinen zu langen Takt",
    (_, song) => {
      let time = song.time;
      for (const bar of song.bars) {
        time = bar.time ?? time;
        expect(bar.notes.length).toBeGreaterThan(0);
        expect(barBeats(bar)).toBeLessThanOrEqual(beatsPerBar(time));
      }
    },
  );

  it("zählt einen Auftakt nicht als Takt", () => {
    expect(openingBars(byId("eg-24"), 2)).toHaveLength(3);
    expect(openingBars(byId("wh-37"), 2)).toHaveLength(2);
  });

  it("erkennt gleiche Anfänge (EG 29 und 39)", () => {
    expect(sameOpening(byId("eg-29"), byId("eg-39"), 2)).toBe(true);
    expect(sameOpening(byId("eg-24"), byId("eg-1"), 2)).toBe(false);
  });
});
