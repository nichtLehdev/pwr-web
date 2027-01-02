import { OPENING_BARS } from "../catalogue";
import { describe, expect, it } from "@jest/globals";
import { CATALOGUE, sameOpening, songPool } from "../catalogue";
import { toneSequence } from "../playback";
import { readStored, recordKey } from "../records";
import {
  advance,
  barTimeMs,
  EXTRA_BAR_MS,
  guessTimeMs,
  OPTION_STEPS,
  pickNumberOptions,
  pickOptions,
  pointsFor,
  START_PROGRESS,
} from "../round";

/** Fester Zufall, damit die Tests stabil bleiben. */
function seeded(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

describe("pointsFor", () => {
  it("zieht je Takt und Fehlversuch 20 ab, mindestens bleiben 20", () => {
    expect(pointsFor(2)).toBe(100);
    expect(pointsFor(3)).toBe(80);
    expect(pointsFor(3, 1)).toBe(60);
    expect(pointsFor(20, 2)).toBe(20);
  });
});

describe("advance", () => {
  it("steigt nach drei Richtigen", () => {
    let progress = START_PROGRESS;
    for (let i = 0; i < 3; i++) progress = advance(progress, true);
    expect(progress).toEqual({ lives: 3, step: 1, correctInStep: 0 });
  });

  it("bleibt auf der höchsten Stufe", () => {
    let progress = START_PROGRESS;
    for (let i = 0; i < 40; i++) progress = advance(progress, true);
    expect(progress.step).toBe(OPTION_STEPS.length - 1);
  });

  it("kostet bei einem Fehler ein Leben und eine Stufe", () => {
    expect(advance({ lives: 3, step: 2, correctInStep: 1 }, false)).toEqual({
      lives: 2,
      step: 1,
      correctInStep: 0,
    });
    expect(advance(START_PROGRESS, false).step).toBe(0);
  });
});

describe("pickOptions", () => {
  it("liefert auf jeder Stufe genug verschiedene Lieder samt dem richtigen", () => {
    const pool = songPool(false);
    const random = seeded(7);
    for (const song of pool) {
      OPTION_STEPS.forEach((count, step) => {
        const options = pickOptions(song, pool, step, random);
        expect(new Set(options.map((o) => o.id)).size).toBe(count);
        expect(options).toContain(song);
        expect(
          options.filter((o) => o !== song && sameOpening(o, song, 2)),
        ).toEqual([]);
      });
    }
  });
});

describe("pickNumberOptions", () => {
  it("enthält die richtige Nummer und keine der gleichen Melodie", () => {
    const song = CATALOGUE.find((s) => s.id === "eg-10")!;
    const options = pickNumberOptions(song, CATALOGUE, seeded(3));
    expect(new Set(options).size).toBe(4);
    expect(options).toContain(10);
    expect(options).not.toContain(365);
  });

  it("entfällt ohne EG-Nummer", () => {
    const song = CATALOGUE.find((s) => s.eg === null)!;
    expect(pickNumberOptions(song, CATALOGUE, seeded(3))).toEqual([]);
  });
});

describe("toneSequence", () => {
  it("macht aus gebundenen Noten einen Ton", () => {
    const song = CATALOGUE.find((s) => s.id === "wh-48")!;
    const heads = song.bars.flatMap((b) => b.notes).filter((n) => n.key);
    const ties = heads.filter((n) => n.tie).length;
    expect(toneSequence(song, song.bars)).toHaveLength(heads.length - ties);
  });
});

describe("Gespeichertes", () => {
  it("übersteht kaputte Werte", () => {
    expect(
      readStored({ mode: 5, records: { auswahl: "x", eintippen: 40 } }),
    ).toEqual({
      settings: {
        mode: "auswahl",
        clef: "treble",
        extras: false,
        byEar: false,
      },
      records: { eintippen: 40 },
    });
  });

  it("trennt Rekorde nach Zusatzliedern und Gehör", () => {
    const key = (extras: boolean, byEar: boolean) =>
      recordKey({ mode: "auswahl", extras, byEar });
    expect(key(true, false)).toBe("auswahl-extra");
    expect(key(false, true)).toBe("auswahl-gehoer");
  });
});

describe("Bedenkzeit", () => {
  it("gibt nach Gehör und beim Eintippen mehr Zeit", () => {
    expect(guessTimeMs("auswahl", true)).toBeGreaterThan(
      guessTimeMs("auswahl", false),
    );
    expect(guessTimeMs("eintippen", false)).toBeGreaterThan(
      guessTimeMs("auswahl", false),
    );
  });

  it("verlängert nur für die ersten zusätzlichen Takte", () => {
    const extra = [1, 2, 3, 4, 5].map((n) => barTimeMs(OPENING_BARS + n));
    expect(extra).toEqual([EXTRA_BAR_MS, EXTRA_BAR_MS, EXTRA_BAR_MS, 0, 0]);
  });
});
