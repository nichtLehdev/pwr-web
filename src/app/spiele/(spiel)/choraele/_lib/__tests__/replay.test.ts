import { describe, expect, it } from "@jest/globals";
import { songPool } from "../catalogue";
import { CHORALE_VARIANTS } from "../records";
import {
  buildQueue,
  replayChorales,
  scoreSong,
  variantSettings,
  type SongPlay,
} from "../replay";

const SEED = 4711;
const pool = songPool(false);
const choosing = buildQueue({ mode: "auswahl", extras: false }, SEED);
const typing = buildQueue({ mode: "eintippen", extras: false }, SEED);

const right = (id: string, eg: number | null): SongPlay => ({
  guesses: [{ text: id, bars: 2 }],
  bonus: eg === null ? null : String(eg),
});
const skipped: SongPlay = { guesses: [], bonus: null };

describe("buildQueue", () => {
  it("deals the same songs for the same seed", () => {
    expect(buildQueue({ mode: "auswahl", extras: false }, SEED)).toEqual(
      choosing,
    );
    expect(
      buildQueue({ mode: "auswahl", extras: false }, SEED + 1),
    ).not.toEqual(choosing);
    expect(typing).toHaveLength(10);
  });

  it("knows every listed variant", () => {
    for (const { id } of CHORALE_VARIANTS)
      expect(variantSettings(id)).not.toBeNull();
    expect(variantSettings("quatsch")).toBeNull();
    expect(variantSettings("auswahl-extra-gehoer")).toEqual({
      mode: "auswahl",
      extras: true,
      byEar: true,
    });
    expect(new Set(CHORALE_VARIANTS.map((v) => v.id)).size).toBe(8);
  });
});

describe("scoreSong", () => {
  const song = pool.find((s) => s.id === "eg-1")!;

  it("takes points for bars and wrong attempts", () => {
    const play = {
      guesses: [
        { text: "Stille Nacht", bars: 2 },
        { text: "Macht hoch die Tür", bars: 3 },
      ],
      bonus: "EG 1",
    };
    expect(scoreSong("eintippen", song, pool, play)).toEqual({
      correct: true,
      points: 60 + 50,
    });
  });

  it("asks for the name after a number", () => {
    const play = (bonus: string) => ({
      guesses: [{ text: "1", bars: 2 }],
      bonus,
    });
    expect(
      scoreSong("eintippen", song, pool, play("Macht hoch die Tür"))?.points,
    ).toBe(150);
    // Dieselbe Nummer noch einmal ist kein Bonus.
    expect(scoreSong("eintippen", song, pool, play("1"))?.points).toBe(100);
  });

  it("rejects hidden bars and extra attempts", () => {
    const guess = (bars: number) => ({ text: "falsch", bars });
    const score = (mode: "auswahl" | "eintippen", bars: number[]) =>
      scoreSong(mode, song, pool, { guesses: bars.map(guess), bonus: null });
    expect(score("eintippen", [4, 2])).toBeNull();
    expect(score("eintippen", [2, 2, 2, 2])).toBeNull();
    expect(score("auswahl", [2, 2])).toBeNull();
    expect(score("eintippen", [1])).toBeNull();
  });
});

describe("replayChorales", () => {
  it("scores a perfect typed round", () => {
    const plays = typing.map((song) => ({
      guesses: [{ text: String(song.eg), bars: 2 }],
      bonus: song.title,
    }));
    expect(replayChorales("eintippen", SEED, plays)).toEqual({
      score: 1500,
      lives: 3,
      finished: true,
    });
  });

  it("ends after three misses and accepts nothing afterwards", () => {
    const plays = [
      right(choosing[0]!.id, choosing[0]!.eg),
      skipped,
      skipped,
      skipped,
    ];
    expect(replayChorales("auswahl", SEED, plays.slice(0, 3))?.finished).toBe(
      false,
    );
    expect(replayChorales("auswahl", SEED, plays)).toEqual({
      score: 150,
      lives: 0,
      finished: true,
    });
    expect(replayChorales("auswahl", SEED, [...plays, skipped])).toBeNull();
  });

  it("gives nothing for answers to another deal", () => {
    const plays = choosing.slice(0, 3).map((s) => right(s.id, s.eg));
    expect(replayChorales("auswahl", SEED, plays)?.score).toBe(450);
    expect(replayChorales("auswahl", SEED + 1, plays)?.score).toBeLessThan(450);
  });
});
