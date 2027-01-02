import {
  INTERVALS,
  isIntervalId,
  type IntervalId,
  type IntervalMode,
} from "./intervals";
import { HIGHEST_MIDI, HIGHEST_NAMING_MIDI, LOWEST_MIDI } from "./pitch";

export type PitchAnswer = "higher" | "lower" | "same";
export type StepAnswer = "step" | "leap";
export type ConsonanceAnswer = "consonant" | "dissonant";
export type Answer = PitchAnswer | StepAnswer | ConsonanceAnswer | IntervalId;

/** Abstand in Halbtönen, beide Grenzen eingeschlossen. */
export type Range = readonly [min: number, max: number];
export type Direction = "up" | "down";

export type Exercise =
  | { kind: "pitch"; distance: Range; withSame?: boolean }
  | {
      kind: "step";
      leap: Range;
      directions: readonly Direction[];
    }
  | {
      kind: "interval";
      intervals: readonly IntervalId[];
      mode: IntervalMode;
    }
  | { kind: "consonance" };

/** Ein Ganzton ist noch ein Schritt, ab der kleinen Terz ist es ein Sprung. */
export const STEP_RANGE: Range = [1, 2];

/** Die Quarte fehlt: Ob sie passt, ist auch unter Musikern strittig. */
export const CONSONANCES: Record<ConsonanceAnswer, readonly number[]> = {
  consonant: [3, 4, 7, 8, 9, 12],
  dissonant: [1, 2, 6, 10, 11],
};

export type Question = {
  exercise: Exercise;
  first: number;
  second: number;
  answer: Answer;
};

export function answersOf(exercise: Exercise): readonly Answer[] {
  if (exercise.kind === "step") return ["step", "leap"];
  if (exercise.kind === "consonance") return ["consonant", "dissonant"];
  if (exercise.kind === "interval") return exercise.intervals;
  return exercise.withSame ? ["higher", "lower", "same"] : ["higher", "lower"];
}

type Rng = () => number;

function intBetween(min: number, max: number, rng: Rng): number {
  return min + Math.floor(rng() * (max - min + 1));
}

function pick<T>(items: readonly T[], rng: Rng): T {
  return items[Math.floor(rng() * items.length)]!;
}

export function shuffled<T>(items: readonly T[], rng: Rng): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

function interval(
  exercise: Extract<Exercise, { kind: "pitch" | "step" }>,
  answer: Answer,
  rng: Rng,
): number {
  if (answer === "same") return 0;
  if (exercise.kind === "pitch") {
    const size = intBetween(...exercise.distance, rng);
    return answer === "higher" ? size : -size;
  }
  const range = answer === "step" ? STEP_RANGE : exercise.leap;
  const size = intBetween(...range, rng);
  return pick(exercise.directions, rng) === "up" ? size : -size;
}

/** Vom selben Anfangston aus; im Zusammenklang ist das der untere. */
export function secondTone(
  first: number,
  id: IntervalId,
  mode: IntervalMode,
): number {
  const { semitones } = INTERVALS[id];
  return mode === "down" ? first - semitones : first + semitones;
}

/** Abstand zum zweiten Ton und der Raum, den alle Antworten zum Vergleichen brauchen. */
function layout(exercise: Exercise, answer: Answer, rng: Rng) {
  if (exercise.kind === "consonance") {
    const delta = pick(CONSONANCES[answer as ConsonanceAnswer], rng);
    return { delta, below: 0, above: delta };
  }
  if (exercise.kind !== "interval") {
    const delta = interval(exercise, answer, rng);
    return { delta, below: Math.max(0, -delta), above: Math.max(0, delta) };
  }
  if (!isIntervalId(answer)) throw new Error(`Kein Intervall: ${answer}`);
  const widest = Math.max(
    ...exercise.intervals.map((id) => INTERVALS[id].semitones),
  );
  const down = exercise.mode === "down";
  return {
    delta: secondTone(0, answer, exercise.mode),
    below: down ? widest : 0,
    above: down ? 0 : widest,
  };
}

export function createQuestion(
  exercise: Exercise,
  answer: Answer,
  rng: Rng = Math.random,
  previous?: Question,
): Question {
  const { delta, below, above } = layout(exercise, answer, rng);
  const min = LOWEST_MIDI + below;
  const highest =
    exercise.kind === "pitch" ? HIGHEST_MIDI : HIGHEST_NAMING_MIDI;
  const max = highest - above;
  let first = intBetween(min, max, rng);
  // Derselbe Anfangston zweimal hintereinander klingt wie eine Wiederholung.
  if (first === previous?.first) first = first < max ? first + 1 : min;
  return { exercise, first, second: first + delta, answer };
}

/** Je Aufgabenart kommen die Antworten gemischt und etwa gleich oft dran. */
export function createQuestions(
  exercises: readonly Exercise[],
  rng: Rng = Math.random,
): Question[] {
  const bags = new Map<Exercise, Answer[]>();
  const questions: Question[] = [];
  for (const exercise of exercises) {
    let bag = bags.get(exercise);
    if (!bag?.length) {
      bag = shuffled(answersOf(exercise), rng);
      bags.set(exercise, bag);
    }
    questions.push(createQuestion(exercise, bag.pop()!, rng, questions.at(-1)));
  }
  return questions;
}
