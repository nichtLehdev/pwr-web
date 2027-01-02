import { OPENING_BARS, sameOpening, similarity } from "./catalogue";
import { acceptedNumbers } from "./match-answer";
import type { Chorale } from "./types";

export type Random = () => number;

/** Antwortmöglichkeiten je Stufe im Modus „Auswahl“. */
export const OPTION_STEPS = [3, 4, 6, 8, 10] as const;
export const CORRECT_PER_STEP = 3;
export const LIVES = 3;

/** Runde im Modus „Eintippen“. */
export const TYPING_ROUND = 10;
export const TYPING_ATTEMPTS = 3;

/** Bedenkzeit je Lied und Bonusfrage: zum Nachschlagen soll sie nicht reichen. */
export const TIME_LIMITS_MS = {
  auswahl: { guess: 15_000, bonus: 8_000 },
  eintippen: { guess: 30_000, bonus: 12_000 },
} as const;
/** Nach Gehör muss der Anfang erst erklingen. */
export const BY_EAR_EXTRA_MS = 5_000;
export const EXTRA_BAR_MS = 3_000;
/** Danach bringt „Noch ein Takt“ keine Zeit mehr, sonst ließe sie sich strecken. */
const TIMED_EXTRA_BARS = 3;

export function guessTimeMs(
  mode: keyof typeof TIME_LIMITS_MS,
  byEar: boolean,
): number {
  return TIME_LIMITS_MS[mode].guess + (byEar ? BY_EAR_EXTRA_MS : 0);
}

/** Zeit, die der gerade aufgedeckte Takt dazugibt. */
export function barTimeMs(shownBars: number): number {
  return shownBars - OPENING_BARS <= TIMED_EXTRA_BARS ? EXTRA_BAR_MS : 0;
}

export const FULL_POINTS = 100;
export const BONUS_POINTS = 50;
const POINTS_PER_HELP = 20;
const MIN_POINTS = 20;

/** 100 Punkte für die ersten Takte, jeder weitere Takt und jeder Fehlversuch kostet 20. */
export function pointsFor(shownBars: number, wrongAttempts = 0): number {
  const helps = shownBars - OPENING_BARS + wrongAttempts;
  return Math.max(MIN_POINTS, FULL_POINTS - helps * POINTS_PER_HELP);
}

export type Progress = { lives: number; step: number; correctInStep: number };

export const START_PROGRESS: Progress = {
  lives: LIVES,
  step: 0,
  correctInStep: 0,
};

/** Alle drei Richtigen eine Stufe hoch; ein Fehler kostet ein Leben und eine Stufe. */
export function advance(progress: Progress, correct: boolean): Progress {
  if (!correct) {
    return {
      lives: progress.lives - 1,
      step: Math.max(0, progress.step - 1),
      correctInStep: 0,
    };
  }
  const correctInStep = progress.correctInStep + 1;
  if (
    correctInStep < CORRECT_PER_STEP ||
    progress.step === OPTION_STEPS.length - 1
  ) {
    return { ...progress, correctInStep };
  }
  return { ...progress, step: progress.step + 1, correctInStep: 0 };
}

export function shuffle<T>(items: readonly T[], random: Random): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j]!, result[i]!];
  }
  return result;
}

/**
 * Antwortmöglichkeiten: je höher die Stufe, desto ähnlicher sind die falschen.
 * Lieder mit gleichem Anfang kommen nie zusammen vor.
 */
export function pickOptions(
  song: Chorale,
  pool: readonly Chorale[],
  step: number,
  random: Random,
): Chorale[] {
  const count = OPTION_STEPS[step] ?? OPTION_STEPS[0];
  const weight = step / (OPTION_STEPS.length - 1);
  const ranked = pool
    .filter(
      (other) =>
        other.id !== song.id && !sameOpening(song, other, OPENING_BARS),
    )
    .map((other) => ({
      other,
      rank: similarity(song, other) * weight + random() * (1.1 - weight),
    }))
    .sort((a, b) => b.rank - a.rank)
    .map(({ other }) => other);
  return shuffle([song, ...ranked.slice(0, count - 1)], random);
}

/** Vier EG-Nummern für die Bonusfrage, falsche bevorzugt aus der Nachbarschaft. */
export function pickNumberOptions(
  song: Chorale,
  pool: readonly Chorale[],
  random: Random,
): number[] {
  if (song.eg === null) return [];
  const right = song.eg;
  const taken = acceptedNumbers(song);
  const wrong = shuffle(
    pool
      .map((other) => other.eg)
      .filter((eg): eg is number => eg !== null && !taken.includes(eg))
      .sort((a, b) => Math.abs(a - right) - Math.abs(b - right))
      .slice(0, 12),
    random,
  ).slice(0, 3);
  return [right, ...wrong].sort((a, b) => a - b);
}
