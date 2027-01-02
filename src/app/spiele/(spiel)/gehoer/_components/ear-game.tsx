"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  CalendarDays,
  Check,
  Equal,
  Footprints,
  Handshake,
  Rabbit,
  Volume2,
  X,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/app/_components/ui/button";
import type { ToniMood } from "../../../_components/toni";
import { GameBarSlot, GameDock } from "../../../_components/game-shell-context";
import {
  GameHead,
  GameStatus,
  LessonFeedback,
  SoundToggle,
  useLessonHearts,
} from "../../../_components/game-kit";
import { PathResult } from "../../../_components/path-result";
import {
  LeaveRunButton,
  ModeButtons,
  PathScreen,
  useDailyDone,
} from "../../../_components/path-screen";
import { markDailyDone } from "../../../_lib/daily";
import {
  DAILY_AFTER_SECTION,
  DAILY_ID,
  runKindOf,
  sectionFinished,
} from "../../../_lib/learning-path";
import { JINGLE_NOTES, RhythmAudio } from "../../../_lib/rhythm/audio";
import { useGameStats } from "../../../_lib/stats/use-game-stats";
import type { TutorialId } from "../../../_lib/tutorials";
import { usePathState } from "../../../_lib/use-path-state";
import {
  buildEarRun,
  EAR_PATH,
  type EarRun,
  type EarStage,
} from "../_lib/path";
import {
  intervalLabel,
  INTERVALS,
  isIntervalId,
  tuneFor,
  type IntervalMode,
} from "../_lib/intervals";
import { midiToHz } from "../_lib/pitch";
import {
  answersOf,
  secondTone,
  type Answer,
  type ConsonanceAnswer,
  type PitchAnswer,
  type Question,
  type StepAnswer,
} from "../_lib/questions";
import { IntervalSteps } from "./interval-steps";

type Phase = "setup" | "play" | "result";

const HEARTS_EMPTY_DELAY_MS = 1200;
const POINTS_FIRST_TRY = 10;
const POINTS_SECOND_TRY = 5;
const TONE_SEC = 0.75;
const TONE_GAP_SEC = 0.15;
const CHORD_SEC = 1.4;
const LEAD_SEC = 0.1;

type WordAnswer = PitchAnswer | StepAnswer | ConsonanceAnswer;

const ANSWERS: Record<WordAnswer, { label: string; icon: LucideIcon }> = {
  higher: { label: "Höher", icon: ArrowUp },
  lower: { label: "Tiefer", icon: ArrowDown },
  same: { label: "Gleich", icon: Equal },
  step: { label: "Schritt", icon: Footprints },
  leap: { label: "Sprung", icon: Rabbit },
  consonant: { label: "Passt", icon: Handshake },
  dissonant: { label: "Reibt", icon: Zap },
};

const SOLUTIONS: Record<WordAnswer, string> = {
  higher: "Der zweite Ton war höher.",
  lower: "Der zweite Ton war tiefer.",
  same: "Beide Töne waren gleich.",
  step: "Das war ein Schritt zum Nachbarton.",
  leap: "Das war ein Sprung.",
  consonant: "Die zwei Töne passen gut zusammen.",
  dissonant: "Die zwei Töne reiben sich.",
};

function usesPlainNames({ exercise }: Question): boolean {
  return (
    exercise.kind === "interval" &&
    !exercise.intervals.some((id) => id.startsWith("kleine-"))
  );
}

function answerLabel(answer: Answer, plain: boolean): string {
  return isIntervalId(answer)
    ? intervalLabel(answer, plain)
    : ANSWERS[answer].label;
}

function solutionText(question: Question): string {
  const { exercise, answer } = question;
  if (!isIntervalId(answer)) return SOLUTIONS[answer];
  const { article } = INTERVALS[answer];
  const label = intervalLabel(answer, usesPlainNames(question));
  const words = label.replace(/^(Kleine|Große) /, (w) => w.toLowerCase());
  const name = `Das war ${article} ${words}.`;
  const tune =
    exercise.kind === "interval" ? tuneFor(answer, exercise.mode) : null;
  return tune ? `${name} Merklied: ${tune}.` : name;
}

function modeOf({ exercise }: Question): IntervalMode {
  if (exercise.kind === "consonance") return "harmonic";
  return exercise.kind === "interval" ? exercise.mode : "up";
}

function questionText({ exercise }: Question): string {
  if (exercise.kind === "consonance") return "Passt es oder reibt es?";
  if (exercise.kind === "interval") return "Welches Intervall?";
  if (exercise.kind === "step") return "Schritt oder Sprung?";
  return exercise.withSame
    ? "Höher, tiefer oder gleich?"
    : "Höher oder tiefer?";
}

function tutorialsFor({ exercise }: EarStage): TutorialId[] {
  if (exercise.kind === "consonance") {
    return ["gehoer-zusammen", "gehoer-passt"];
  }
  if (exercise.kind === "interval") {
    const intervals = exercise.intervals.map(
      (id) => `intervall-${id}` as const,
    );
    const sizes: TutorialId[] = exercise.intervals.some((id) =>
      id.startsWith("kleine-"),
    )
      ? ["gehoer-klein-gross"]
      : [];
    const mode: TutorialId[] =
      exercise.mode === "down"
        ? ["gehoer-abwaerts"]
        : exercise.mode === "harmonic"
          ? ["gehoer-zusammen"]
          : [];
    return [...mode, ...sizes, ...intervals];
  }
  if (exercise.kind === "step") return ["gehoer-schritt"];
  return exercise.withSame
    ? ["gehoer-start", "gehoer-gleich"]
    : ["gehoer-start"];
}

/** Spielt die zwei Töne und meldet, welcher gerade klingt. */
function useTonePair() {
  const [audio] = useState(() => new RhythmAudio());
  const [sounding, setSounding] = useState<readonly number[]>([]);
  const timers = useRef<number[]>([]);
  /** Zählt jeden Start und Stopp; ein überholter Start darf nicht mehr klingen. */
  const turn = useRef(0);

  const stop = useCallback(() => {
    turn.current++;
    timers.current.forEach((timer) => window.clearTimeout(timer));
    timers.current = [];
    audio.cancelScheduled();
    setSounding([]);
  }, [audio]);

  const play = useCallback(
    async (first: number, second: number, mode: IntervalMode) => {
      stop();
      const current = turn.current;
      await audio.ensure();
      if (current !== turn.current) return;
      const start = audio.now() + LEAD_SEC;
      const together = mode === "harmonic";
      const length = together ? CHORD_SEC : TONE_SEC;
      [first, second].forEach((midi, i) => {
        const offset = together ? 0 : i * (TONE_SEC + TONE_GAP_SEC);
        audio.scheduleNote(start + offset, length, midiToHz(midi));
        const at = (LEAD_SEC + offset) * 1000;
        timers.current.push(
          window.setTimeout(() => setSounding(together ? [0, 1] : [i]), at),
          window.setTimeout(() => setSounding([]), at + length * 900),
        );
      });
    },
    [audio, stop],
  );

  useEffect(
    () => () => {
      stop();
      audio.close();
    },
    [audio, stop],
  );

  const jingle = useCallback(
    () => audio.jingle(JINGLE_NOTES.slice(0, 3), 0.09),
    [audio],
  );

  return { sounding, play, stop, jingle };
}

export function EarGame() {
  const { recordResult } = useGameStats("gehoer");
  const pathState = usePathState(EAR_PATH, "gehoer");
  const { sounding, play, stop, jingle } = useTonePair();
  const [phase, setPhase] = useState<Phase>("setup");
  const [run, setRun] = useState<EarRun | null>(null);
  const [outcome, setOutcome] = useState<{
    percent: number;
    passed: boolean;
  } | null>(null);
  const dailyDone = useDailyDone("gehoer", phase);
  const [index, setIndex] = useState(0);
  const [wrongPicks, setWrongPicks] = useState<Answer[]>([]);
  const [solved, setSolved] = useState(false);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [firstTryCount, setFirstTryCount] = useState(0);

  const finishRef = useRef<(completed: boolean) => void>(() => undefined);
  const emptyTimer = useRef<number | null>(null);
  const clearEmptyTimer = useCallback(() => {
    if (emptyTimer.current !== null) window.clearTimeout(emptyTimer.current);
    emptyTimer.current = null;
  }, []);
  useEffect(() => clearEmptyTimer, [clearEmptyTimer]);
  const {
    hearts,
    lose: loseHeart,
    reset: resetHearts,
  } = useLessonHearts(() => {
    emptyTimer.current = window.setTimeout(
      () => finishRef.current(false),
      HEARTS_EMPTY_DELAY_MS,
    );
  });

  const question = run?.questions[index] ?? null;
  const options = question ? answersOf(question.exercise) : [];
  /** Bei zwei Antworten wäre der zweite Versuch geschenkt: Dann wird aufgelöst. */
  const revealed = solved || (options.length === 2 && wrongPicks.length > 0);
  const mood: ToniMood = solved
    ? "happy"
    : wrongPicks.length > 0
      ? "oops"
      : "listen";

  const playQuestion = (next: Question) =>
    void play(next.first, next.second, modeOf(next));

  /** Nach der Auflösung klingt jede Antwort vom selben Anfangston aus. */
  const comparable = revealed && question?.exercise.kind === "interval";

  const beginQuestion = (next: Question) => {
    setWrongPicks([]);
    setSolved(false);
    playQuestion(next);
  };

  const startRun = (id: string) => {
    const active = buildEarRun(id, pathState.progress);
    clearEmptyTimer();
    setRun(active);
    setOutcome(null);
    pathState.clearCelebration();
    resetHearts.current();
    setIndex(0);
    setScore(0);
    setStreak(0);
    setBestStreak(0);
    setFirstTryCount(0);
    setPhase("play");
    beginQuestion(active.questions[0]!);
  };

  const pick = (answer: Answer) => {
    if (!question || hearts === 0) return;
    if (comparable && isIntervalId(answer)) {
      const mode = modeOf(question);
      const second = secondTone(question.first, answer, mode);
      void play(question.first, second, mode);
      return;
    }
    if (revealed) return;
    if (wrongPicks.includes(answer)) return;
    if (answer !== question.answer) {
      setWrongPicks((picks) => [...picks, answer]);
      setStreak(0);
      loseHeart.current();
      return;
    }
    setSolved(true);
    stop();
    jingle();
    if (wrongPicks.length > 0) {
      setScore((s) => s + POINTS_SECOND_TRY);
      return;
    }
    setScore((s) => s + POINTS_FIRST_TRY);
    setFirstTryCount((n) => n + 1);
    setStreak(streak + 1);
    setBestStreak(Math.max(bestStreak, streak + 1));
  };

  const finish = (completed: boolean) => {
    stop();
    clearEmptyTimer();
    if (!run) return;
    const maxScore = run.questions.length * POINTS_FIRST_TRY;
    const percent = Math.round((100 * score) / maxScore);
    const { passed } = run.daily
      ? { passed: false }
      : pathState.record(run.id, { percent, completed });
    if (run.daily) markDailyDone("gehoer");
    setOutcome({ percent, passed });
    recordResult({
      score,
      maxScore,
      streak: bestStreak,
      meta: { stage: run.id, kind: runKindOf(EAR_PATH, run.id), passed },
    });
    setPhase("result");
  };
  useEffect(() => {
    finishRef.current = finish;
  });

  const advance = () => {
    if (!run) return;
    const next = run.questions[index + 1];
    if (!next) {
      finish(true);
      return;
    }
    setIndex(index + 1);
    beginQuestion(next);
  };

  const backToSetup = () => {
    stop();
    clearEmptyTimer();
    setPhase("setup");
  };

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-[clamp(0.5rem,1.8svh,1.25rem)]">
      {phase === "setup" && (
        <PathScreen
          path={EAR_PATH}
          state={pathState}
          tutorials={tutorialsFor}
          head={
            <GameHead
              title="Gehörtraining"
              text="Du hörst zwei Töne und sagst, was passiert ist. Du kannst sie so oft hören, wie du magst."
              weltTitle="Ohren auf!"
              aside={<SoundToggle rewards={false} />}
            />
          }
          onStart={() => startRun(pathState.selectedId)}
          modes={
            <ModeButtons
              buttons={[
                {
                  key: "daily",
                  label: "Tagestraining",
                  icon: CalendarDays,
                  status: dailyDone
                    ? "Heute geschafft, morgen gibt es ein neues"
                    : "Doppelte XP",
                  highlight: !dailyDone,
                  done: dailyDone,
                  locked: sectionFinished(
                    EAR_PATH,
                    DAILY_AFTER_SECTION,
                    pathState.progress,
                  )
                    ? null
                    : "Schaff erst Abschnitt 2",
                  onClick: () => startRun(DAILY_ID),
                },
              ]}
            />
          }
        />
      )}

      {phase === "play" && question && run && (
        <div className="flex flex-col gap-4 pb-2">
          <GameBarSlot>
            <LeaveRunButton onLeave={backToSetup} />
          </GameBarSlot>

          <div role="status">
            <GameStatus
              mood={mood}
              message={questionText(question)}
              question={
                solved
                  ? "Richtig gehört"
                  : wrongPicks.length > 0
                    ? "Daneben"
                    : questionText(question)
              }
              hearts={hearts}
              progress={index / run.questions.length}
            />
          </div>

          {revealed && isIntervalId(question.answer) ? (
            <IntervalSteps
              semitones={INTERVALS[question.answer].semitones}
              down={modeOf(question) === "down"}
            />
          ) : (
            <div className="flex justify-center gap-6 py-2" aria-hidden>
              {/* `!`: Die Spielwelt rundet orangefarbene und umrandete Flächen sonst eckig. */}
              {[0, 1].map((i) => (
                <span
                  key={i}
                  className={cn(
                    "condensed flex h-20 w-20 items-center justify-center rounded-full! border-[3px] text-3xl font-extrabold transition-transform",
                    sounding.includes(i)
                      ? "border-primary bg-primary text-ink scale-110"
                      : "border-rule text-dark dark:border-night-rule dark:text-night-muted",
                  )}
                >
                  {i + 1}
                </span>
              ))}
            </div>
          )}

          <div
            className={cn(
              "gap-3",
              options.length === 4 ? "grid grid-cols-2" : "flex",
            )}
            role="group"
            aria-label="Antworten"
          >
            {options.map((answer) => {
              const label = answerLabel(answer, usesPlainNames(question));
              const isWrong = wrongPicks.includes(answer);
              const isRight = revealed && answer === question.answer;
              const Icon = isIntervalId(answer)
                ? comparable
                  ? Volume2
                  : null
                : ANSWERS[answer].icon;
              const Mark = isRight ? Check : isWrong ? X : Icon;
              const inactive = !comparable && (revealed || isWrong);
              return (
                <button
                  key={`${index}-${answer}`}
                  type="button"
                  aria-disabled={inactive}
                  aria-label={`${label}${
                    isRight ? ", richtig" : isWrong ? ", falsch" : ""
                  }${comparable ? ", anhören" : ""}`}
                  onClick={() => pick(answer)}
                  className={cn(
                    "spiel-tile flex min-h-28 min-w-0 flex-1 flex-col items-center justify-center gap-2 px-2 py-4 text-center text-lg leading-tight font-extrabold focus-visible:outline-3 focus-visible:outline-offset-3",
                    isRight && "on-orange bg-primary text-ink spiel-stamp",
                    isWrong && "text-paper spiel-shake bg-red-700",
                    inactive && "cursor-default",
                  )}
                >
                  {Mark && (
                    <Mark className="h-9 w-9 stroke-[2.5]" aria-hidden />
                  )}
                  {label}
                </button>
              );
            })}
          </div>

          <GameDock>
            <div className="flex flex-col gap-2">
              {solved ? (
                <LessonFeedback
                  tone="right"
                  title="Richtig!"
                  text={solutionText(question)}
                />
              ) : wrongPicks.length > 0 ? (
                <LessonFeedback
                  tone="wrong"
                  title="Das war es nicht"
                  text={
                    revealed ? solutionText(question) : "Hör noch einmal hin."
                  }
                />
              ) : null}
              {/* Auch nach der Auflösung noch einmal hören, sonst lernt das Ohr nichts daraus. */}
              <Button
                type="button"
                size="lg"
                variant={revealed ? "outline" : "primary"}
                className={cn("w-full", !revealed && "spiel-action")}
                onClick={() => playQuestion(question)}
              >
                Nochmal hören
              </Button>
              {revealed && (
                <Button
                  type="button"
                  size="lg"
                  className="spiel-action w-full"
                  disabled={hearts === 0}
                  onClick={advance}
                >
                  {index + 1 >= run.questions.length
                    ? "Zum Ergebnis"
                    : "Weiter"}
                </Button>
              )}
            </div>
          </GameDock>
        </div>
      )}

      {phase === "result" && run && outcome && (
        <PathResult
          percent={outcome.percent}
          value={String(score)}
          valueLabel={`von ${run.questions.length * POINTS_FIRST_TRY} Punkten`}
          rows={[
            [
              "Beim ersten Versuch richtig",
              `${firstTryCount} von ${run.questions.length}`,
            ],
            ["Beste Serie", String(bestStreak)],
          ]}
          challenge={
            run.challengeSection === null
              ? null
              : {
                  passed: outcome.passed,
                  nextSection: EAR_PATH.sections[run.challengeSection + 1]
                    ? run.challengeSection + 2
                    : null,
                }
          }
          onAgain={() => startRun(run.id)}
          onContinue={backToSetup}
        />
      )}
    </div>
  );
}
