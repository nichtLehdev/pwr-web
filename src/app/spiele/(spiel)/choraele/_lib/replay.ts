import { seededRng } from "../../../_lib/seeded-rng";
import { OPENING_BARS, songPool } from "./catalogue";
import { matchAnswer, matchesNumber, matchTitle } from "./match-answer";
import { recordKey } from "./records";
import {
  advance,
  BONUS_POINTS,
  pointsFor,
  shuffle,
  START_PROGRESS,
  TYPING_ATTEMPTS,
  TYPING_ROUND,
} from "./round";
import type { Chorale, GameMode, GameSettings } from "./types";

/**
 * Choräle-Bestenliste: Das Gerät schickt, was geraten wurde. Der Server kennt aus dem
 * Startwert dieselben Lieder und zählt die Punkte selbst.
 */
type RankedSettings = Pick<GameSettings, "mode" | "extras">;

export const CHORALE_VARIANTS = [
  { id: "auswahl", label: "Auswahl" },
  { id: "eintippen", label: "Eintippen" },
  { id: "auswahl-extra", label: "Auswahl mit Weihnachtsliedern" },
  { id: "eintippen-extra", label: "Eintippen mit Weihnachtsliedern" },
] as const;

export function variantSettings(variant: string): RankedSettings | null {
  const all: RankedSettings[] = [
    { mode: "auswahl", extras: false },
    { mode: "auswahl", extras: true },
    { mode: "eintippen", extras: false },
    { mode: "eintippen", extras: true },
  ];
  return all.find((settings) => recordKey(settings) === variant) ?? null;
}

export type SongPlay = {
  /** Auswahl: Kennung des Lieds, Eintippen: der Text; dazu die offenen Takte. */
  guesses: { text: string; bars: number }[];
  bonus: string | null;
};

export function buildQueue(settings: RankedSettings, seed: number): Chorale[] {
  return shuffle(songPool(settings.extras), seededRng(seed)).slice(
    0,
    settings.mode === "eintippen" ? TYPING_ROUND : undefined,
  );
}

function scoreBonus(
  bonus: string | null,
  song: Chorale,
  by: "number" | "name",
  pool: readonly Chorale[],
): number {
  if (bonus === null || song.eg === null) return 0;
  const right =
    by === "name"
      ? matchesNumber(bonus, song)
      : matchTitle(bonus, song, pool).kind === "right";
  return right ? BONUS_POINTS : 0;
}

/** `null`, wenn die Angaben zu keinem echten Spiel passen. */
export function scoreSong(
  mode: GameMode,
  song: Chorale,
  pool: readonly Chorale[],
  play: SongPlay,
): { correct: boolean; points: number } | null {
  const attempts = mode === "auswahl" ? 1 : TYPING_ATTEMPTS;
  if (play.guesses.length > attempts) return null;
  let bars = OPENING_BARS;
  for (const [wrong, guess] of play.guesses.entries()) {
    // Takte lassen sich nicht wieder zudecken.
    if (guess.bars < bars) return null;
    bars = guess.bars;
    if (mode === "auswahl") {
      if (guess.text !== song.id) continue;
      const bonus = scoreBonus(play.bonus, song, "name", pool);
      return { correct: true, points: pointsFor(bars) + bonus };
    }
    const result = matchAnswer(guess.text, song, pool, bars);
    if (result.kind !== "right") continue;
    const bonus = scoreBonus(play.bonus, result.song, result.by, pool);
    return { correct: true, points: pointsFor(bars, wrong) + bonus };
  }
  return { correct: false, points: 0 };
}

export function replayChorales(
  variant: string,
  seed: number,
  plays: readonly SongPlay[],
): { score: number; lives: number; finished: boolean } | null {
  const settings = variantSettings(variant);
  if (!settings) return null;
  const pool = songPool(settings.extras);
  const queue = buildQueue(settings, seed);
  let score = 0;
  let progress = START_PROGRESS;
  for (const [index, play] of plays.entries()) {
    const song = queue[index];
    if (!song || progress.lives <= 0) return null;
    const result = scoreSong(settings.mode, song, pool, play);
    if (!result) return null;
    score += result.points;
    if (settings.mode === "auswahl")
      progress = advance(progress, result.correct);
  }
  return {
    score,
    lives: progress.lives,
    finished: plays.length >= queue.length || progress.lives <= 0,
  };
}
