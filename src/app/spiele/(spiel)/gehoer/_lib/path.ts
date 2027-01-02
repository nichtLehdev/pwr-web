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
    title: "Prime, Quinte, Oktave",
    stages: [
      between("up", "prime-quinte", "Die Quinte", "Gleich oder Quinte?", [
        "prime",
        "quinte",
      ]),
      between("up", "quinte-oktave", "Die Oktave", "Quinte oder Oktave?", [
        "quinte",
        "oktave",
      ]),
      between("up", "reine", "Alle drei", "Prime, Quinte oder Oktave?", [
        "prime",
        "quinte",
        "oktave",
      ]),
    ],
  },
  {
    title: "Terzen und Quarte",
    stages: [
      between("up", "terzen", "Die Terzen", "Klein oder groß?", [
        "kleine-terz",
        "grosse-terz",
      ]),
      between("up", "quarte", "Die Quarte", "Terz oder Quarte?", [
        "grosse-terz",
        "quarte",
      ]),
      between("up", "terz-quarte", "Terz und Quarte", "Drei zur Auswahl", [
        "kleine-terz",
        "grosse-terz",
        "quarte",
      ]),
      between("up", "bis-quinte", "Bis zur Quinte", "Vier zur Auswahl", [
        "kleine-terz",
        "grosse-terz",
        "quarte",
        "quinte",
      ]),
    ],
  },
  {
    title: "Sekunden",
    stages: [
      between("up", "sekunden", "Die Sekunden", "Klein oder groß?", [
        "kleine-sekunde",
        "grosse-sekunde",
      ]),
      between("up", "sekunde-terz", "Sekunde oder Terz", "Nah beieinander", [
        "grosse-sekunde",
        "kleine-terz",
      ]),
      between("up", "eng", "Alles Enge", "Sekunden und Terzen", [
        "kleine-sekunde",
        "grosse-sekunde",
        "kleine-terz",
        "grosse-terz",
      ]),
    ],
  },
  {
    title: "Große Abstände",
    stages: [
      between("up", "sexten", "Die Sexten", "Klein oder groß?", [
        "kleine-sexte",
        "grosse-sexte",
      ]),
      between("up", "septimen", "Die Septimen", "Kurz vor der Oktave", [
        "kleine-septime",
        "grosse-septime",
      ]),
      between("up", "tritonus", "Der Tritonus", "Zwischen Quarte und Quinte", [
        "quarte",
        "tritonus",
        "quinte",
      ]),
      between("up", "weite", "Alles Weite", "Vier zur Auswahl", [
        "quinte",
        "grosse-sexte",
        "kleine-septime",
        "oktave",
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
      between("down", "ab-terzen", "Terzen und Quarte", "Abwärts gehört", [
        "kleine-terz",
        "grosse-terz",
        "quarte",
      ]),
      between("down", "ab-sekunden", "Sekunden", "Nah nach unten", [
        "kleine-sekunde",
        "grosse-sekunde",
        "kleine-terz",
      ]),
      between("down", "ab-gemischt", "Gemischt", "Vier zur Auswahl", [
        "grosse-sekunde",
        "grosse-terz",
        "quarte",
        "quinte",
      ]),
    ],
  },
  {
    title: "Zusammenklang",
    stages: [
      between("harmonic", "zu-rein", "Rein oder reibend", "Beide zugleich", [
        "grosse-sekunde",
        "quinte",
        "oktave",
      ]),
      between("harmonic", "zu-terzen", "Mit Terzen", "Beide zugleich", [
        "grosse-sekunde",
        "grosse-terz",
        "quinte",
      ]),
      between("harmonic", "zu-gemischt", "Gemischt", "Vier zur Auswahl", [
        "kleine-terz",
        "grosse-terz",
        "quarte",
        "quinte",
      ]),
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
