import {
  createLearningPath,
  DAILY_ID,
  pickDailyStages,
  type PathProgress,
  type PathStage,
} from "../../../_lib/learning-path";
import type { IntervalId, IntervalMode } from "./intervals";
import { createQuestions, type Exercise, type Question } from "./questions";

export type EarStage = PathStage & { exercise: Exercise };

const pitch = (
  id: string,
  title: string,
  hint: string,
  distance: readonly [number, number],
  withSame = false,
): EarStage => ({
  id,
  title,
  hint,
  exercise: { kind: "pitch", distance, withSame },
});

const between = (
  mode: IntervalMode,
  id: string,
  title: string,
  hint: string,
  intervals: readonly IntervalId[],
): EarStage => ({
  id,
  title,
  hint,
  exercise: { kind: "interval", intervals, mode },
});

export const EAR_PATH = createLearningPath<EarStage>([
  {
    title: "Höher oder tiefer",
    stages: [
      pitch("weit", "Weit auseinander", "Der Unterschied ist groß", [12, 19]),
      pitch("mittel", "Etwas näher", "Die Töne rücken zusammen", [5, 9]),
      pitch("nah", "Ganz nah", "Jetzt genau hinhören", [3, 4]),
      pitch("nachbarn", "Nachbartöne", "Nur ein kleiner Schritt", [1, 2]),
      pitch("gleich", "Oder gleich?", "Manchmal bleibt der Ton", [1, 7], true),
    ],
  },
  {
    title: "Prime, Sekunde, Terz",
    stages: [
      between("up", "prime-sekunde", "Die Sekunde", "Gleich oder Nachbarton?", [
        "prime",
        "grosse-sekunde",
      ]),
      between("up", "sekunde-terz", "Die Terz", "Sekunde oder Terz?", [
        "grosse-sekunde",
        "grosse-terz",
      ]),
      between("up", "bis-terz", "Alle drei", "Prime, Sekunde oder Terz?", [
        "prime",
        "grosse-sekunde",
        "grosse-terz",
      ]),
    ],
  },
  {
    title: "Quarte und Quinte",
    stages: [
      between("up", "terz-quarte", "Die Quarte", "Terz oder Quarte?", [
        "grosse-terz",
        "quarte",
      ]),
      between("up", "quarte-quinte", "Die Quinte", "Quarte oder Quinte?", [
        "quarte",
        "quinte",
      ]),
      between("up", "bis-quinte", "Bis zur Quinte", "Vier zur Auswahl", [
        "grosse-sekunde",
        "grosse-terz",
        "quarte",
        "quinte",
      ]),
    ],
  },
  {
    title: "Bis zur Oktave",
    stages: [
      between("up", "quinte-sexte", "Die Sexte", "Quinte oder Sexte?", [
        "quinte",
        "grosse-sexte",
      ]),
      between("up", "sexte-septime", "Die Septime", "Sexte oder Septime?", [
        "grosse-sexte",
        "grosse-septime",
      ]),
      between("up", "septime-oktave", "Die Oktave", "Septime oder Oktave?", [
        "grosse-septime",
        "oktave",
      ]),
      between("up", "weite", "Alles Weite", "Vier zur Auswahl", [
        "quinte",
        "grosse-sexte",
        "grosse-septime",
        "oktave",
      ]),
    ],
  },
  {
    title: "Schritt oder Sprung",
    stages: [
      {
        id: "sprung-weit",
        title: "Große Sprünge",
        hint: "Geht der Ton einen Schritt oder springt er weit?",
        exercise: { kind: "step", leap: [7, 12], directions: ["up"] },
      },
      {
        id: "sprung-klein",
        title: "Kleine Sprünge",
        hint: "Die Sprünge werden kleiner",
        exercise: { kind: "step", leap: [4, 7], directions: ["up"] },
      },
      {
        id: "sprung-gemischt",
        title: "Rauf und runter",
        hint: "Aufwärts und abwärts gemischt",
        exercise: { kind: "step", leap: [3, 7], directions: ["up", "down"] },
      },
    ],
  },
  {
    title: "Klein oder groß",
    stages: [
      between("up", "sekunden", "Die Sekunden", "Klein oder groß?", [
        "kleine-sekunde",
        "grosse-sekunde",
      ]),
      between("up", "terzen", "Die Terzen", "Klein oder groß?", [
        "kleine-terz",
        "grosse-terz",
      ]),
      between("up", "sexten", "Die Sexten", "Klein oder groß?", [
        "kleine-sexte",
        "grosse-sexte",
      ]),
      between("up", "septimen", "Die Septimen", "Klein oder groß?", [
        "kleine-septime",
        "grosse-septime",
      ]),
      between("up", "tritonus", "Der Tritonus", "Zwischen Quarte und Quinte", [
        "quarte",
        "tritonus",
        "quinte",
      ]),
    ],
  },
  {
    title: "Abwärts",
    stages: [
      between("down", "ab-rein", "Quinte und Oktave", "Jetzt geht es runter", [
        "quinte",
        "oktave",
      ]),
      between("down", "ab-terzen", "Bis zur Quarte", "Abwärts gehört", [
        "grosse-sekunde",
        "grosse-terz",
        "quarte",
      ]),
      between("down", "ab-gemischt", "Bis zur Quinte", "Vier zur Auswahl", [
        "grosse-sekunde",
        "grosse-terz",
        "quarte",
        "quinte",
      ]),
      between("down", "ab-klein-gross", "Klein oder groß", "Abwärts gehört", [
        "kleine-terz",
        "grosse-terz",
      ]),
    ],
  },
  {
    title: "Zusammenklang",
    stages: [
      {
        id: "passt-reibt",
        title: "Passt oder reibt?",
        hint: "Beide zugleich",
        exercise: { kind: "consonance" },
      },
      between("harmonic", "zu-rein", "Rein oder reibend", "Beide zugleich", [
        "grosse-sekunde",
        "quinte",
        "oktave",
      ]),
      between("harmonic", "zu-terzen", "Mit Terz", "Beide zugleich", [
        "grosse-sekunde",
        "grosse-terz",
        "quinte",
      ]),
      between(
        "harmonic",
        "zu-gemischt",
        "Klein oder groß",
        "Vier zur Auswahl",
        ["kleine-terz", "grosse-terz", "quarte", "quinte"],
      ),
    ],
  },
]);

export const LESSON_ROUNDS = 8;
export const CHALLENGE_ROUNDS = 10;

export type EarRun = {
  id: string;
  questions: Question[];
  challengeSection: number | null;
  daily: boolean;
};

export function buildEarRun(
  id: string,
  progress: PathProgress = {},
  rng: () => number = Math.random,
): EarRun {
  if (id === DAILY_ID) {
    const stages = pickDailyStages(EAR_PATH, progress, LESSON_ROUNDS, rng);
    return {
      id,
      questions: createQuestions(
        stages.map((s) => s.exercise),
        rng,
      ),
      challengeSection: null,
      daily: true,
    };
  }
  const challengeSection = EAR_PATH.parseChallengeId(id);
  const stage = EAR_PATH.stageById(id) ?? EAR_PATH.stages[0]!;
  const stages =
    challengeSection !== null
      ? EAR_PATH.challengeStages(challengeSection, {
          min: CHALLENGE_ROUNDS,
          max: CHALLENGE_ROUNDS,
        })
      : Array.from({ length: LESSON_ROUNDS }, () => stage);
  return {
    id,
    questions: createQuestions(
      stages.map((s) => s.exercise),
      rng,
    ),
    challengeSection,
    daily: false,
  };
}
