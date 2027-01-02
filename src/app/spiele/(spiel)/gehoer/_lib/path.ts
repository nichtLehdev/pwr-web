import {
  createLearningPath,
  DAILY_ID,
  pickDailyStages,
  type PathProgress,
  type PathStage,
} from "../../../_lib/learning-path";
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
