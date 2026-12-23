"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { Heart, Play, Square } from "lucide-react";
import { Button } from "@/app/_components/ui/button";
import { Input } from "@/app/_components/ui/input";
import { cn } from "@/lib/utils";
import { GameBarSlot, GameDock } from "../../../_components/game-shell-context";
import { GameStepIndicator } from "../../../_components/game-step-indicator";
import { GAME_FOCUS_RING } from "../../../_lib/focus-ring";
import { loadGameState, saveGameSettings } from "../../../_lib/stats/storage";
import { useGameStats } from "../../../_lib/stats/use-game-stats";
import {
  hasMoreBars,
  OPENING_BARS,
  openingBars,
  songPool,
} from "../_lib/catalogue";
import { matchAnswer, matchesNumber, matchTitle } from "../_lib/match-answer";
import { toneSequence } from "../_lib/playback";
import {
  DEFAULT_SETTINGS,
  readStored,
  recordKey,
  type Records,
} from "../_lib/records";
import {
  advance,
  BONUS_POINTS,
  FULL_POINTS,
  LIVES,
  pickNumberOptions,
  pickOptions,
  pointsFor,
  shuffle,
  START_PROGRESS,
  TYPING_ATTEMPTS,
  TYPING_ROUND,
  type Progress,
} from "../_lib/round";
import type { Chorale, GameSettings } from "../_lib/types";
import { MelodyStaffLoader } from "./melody-staff-loader";
import { ResultView, type PlayedSong } from "./result-view";
import { SetupView } from "./setup-view";
import { useMelodyPlayer } from "./use-melody-player";

type Phase = "setup" | "play" | "result";

type Question = {
  song: Chorale;
  options: Chorale[];
  numberOptions: number[];
  shownBars: number;
  wrongAttempts: number;
  /** `guess` raten, `bonus` Nummer oder Name dazu, `solved` Auflösung. */
  stage: "guess" | "bonus" | "solved";
  /** Was die Bonusfrage sucht. */
  bonusFor: "number" | "name" | null;
  correct: boolean;
  points: number;
  bonus: "won" | "missed" | null;
  message: string | null;
};

const STEPS = ["Setup", "Spielen", "Auswertung"] as const;

function newQuestion(
  song: Chorale,
  pool: Chorale[],
  settings: GameSettings,
  step: number,
): Question {
  const choosing = settings.mode === "auswahl";
  return {
    song,
    options: choosing ? pickOptions(song, pool, step, Math.random) : [],
    numberOptions: choosing ? pickNumberOptions(song, pool, Math.random) : [],
    shownBars: OPENING_BARS,
    wrongAttempts: 0,
    stage: "guess",
    bonusFor: null,
    correct: false,
    points: 0,
    bonus: null,
    message: null,
  };
}

export function ChoraleGame() {
  const { recordResult } = useGameStats("choraele");
  const [settings, setSettings] = useState<GameSettings>(DEFAULT_SETTINGS);
  const [records, setRecords] = useState<Records>({});
  const [phase, setPhase] = useState<Phase>("setup");
  const [queue, setQueue] = useState<Chorale[]>([]);
  const [question, setQuestion] = useState<Question | null>(null);
  const [progress, setProgress] = useState<Progress>(START_PROGRESS);
  const [played, setPlayed] = useState<PlayedSong[]>([]);
  const [newRecord, setNewRecord] = useState(false);
  const [text, setText] = useState("");
  const startedAt = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const player = useMelodyPlayer();

  const typing = settings.mode === "eintippen";
  const pool = useMemo(() => songPool(settings.extras), [settings.extras]);
  const score = played.reduce((sum, entry) => sum + entry.points, 0);

  // Gespeichertes erst nach dem Mount lesen (SSR-sicher).
  useEffect(() => {
    const stored = readStored(loadGameState("choraele").settings);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSettings(stored.settings);
    setRecords(stored.records);
  }, []);

  const changeSettings = useCallback(
    (next: GameSettings) => {
      setSettings(next);
      saveGameSettings("choraele", { ...next, records });
    },
    [records],
  );

  // Fokus dorthin, wo es weitergeht: Eingabefeld oder „Weiter“.
  const stage = question?.stage;
  const songId = question?.song.id;
  useEffect(() => {
    if (phase !== "play") return;
    if (stage === "solved") nextRef.current?.focus();
    else if (typing) inputRef.current?.focus();
  }, [phase, stage, songId, typing]);

  const start = () => {
    const songs = shuffle(pool, Math.random).slice(
      0,
      typing ? TYPING_ROUND : undefined,
    );
    setQueue(songs);
    setPlayed([]);
    setProgress(START_PROGRESS);
    setNewRecord(false);
    setText("");
    setQuestion(newQuestion(songs[0]!, pool, settings, 0));
    startedAt.current = Date.now();
    setPhase("play");
  };

  const goToSetup = () => {
    player.stop();
    setPhase("setup");
  };

  /** Lied abschließen: Auflösung zeigen und Punkte verbuchen. */
  const solve = (base: Question, change: Partial<Question>) => {
    const done: Question = {
      ...base,
      ...change,
      stage: "solved",
      message: null,
    };
    setQuestion(done);
    setText("");
    setPlayed((list) => [
      ...list,
      { song: done.song, points: done.points, correct: done.correct },
    ]);
    if (!typing) setProgress((p) => advance(p, done.correct));
  };

  const answeredRight = (base: Question, bonusFor: "number" | "name") => {
    const points = pointsFor(base.shownBars, base.wrongAttempts);
    if (base.song.eg === null) {
      solve(base, { correct: true, points });
      return;
    }
    setText("");
    setQuestion({
      ...base,
      correct: true,
      points,
      stage: "bonus",
      bonusFor,
      message: null,
    });
  };

  const answerBonus = (right: boolean) => {
    if (!question) return;
    solve(question, {
      bonus: right ? "won" : "missed",
      points: question.points + (right ? BONUS_POINTS : 0),
    });
  };

  const submitText = (event: FormEvent) => {
    event.preventDefault();
    if (!question || text.trim() === "") return;

    if (question.stage === "bonus") {
      if (question.bonusFor === "number") {
        answerBonus(matchesNumber(text, question.song));
        return;
      }
      const result = matchTitle(text, question.song, pool);
      if (result.kind === "ambiguous") {
        setQuestion({
          ...question,
          message: "So beginnen mehrere Lieder. Schreib noch etwas mehr.",
        });
        return;
      }
      answerBonus(result.kind === "right");
      return;
    }

    const result = matchAnswer(text, question.song, pool, question.shownBars);
    if (result.kind === "ambiguous") {
      setQuestion({
        ...question,
        message: "So beginnen mehrere Lieder. Schreib noch etwas mehr.",
      });
      return;
    }
    if (result.kind === "right") {
      // Bei gleichem Anfang zählt das Lied, das genannt wurde.
      answeredRight(
        { ...question, song: result.song },
        result.by === "number" ? "name" : "number",
      );
      return;
    }
    const wrongAttempts = question.wrongAttempts + 1;
    if (wrongAttempts >= TYPING_ATTEMPTS) {
      solve({ ...question, wrongAttempts }, { correct: false, points: 0 });
      return;
    }
    const left = TYPING_ATTEMPTS - wrongAttempts;
    setQuestion({
      ...question,
      wrongAttempts,
      message: `„${text.trim()}“ ist es nicht. Noch ${left} ${left === 1 ? "Versuch" : "Versuche"}.`,
    });
    setText("");
  };

  const finish = () => {
    const key = recordKey(settings);
    const isRecord = score > (records[key] ?? 0);
    if (isRecord) {
      setRecords({ ...records, [key]: score });
      setNewRecord(true);
    }
    recordResult({
      score,
      maxScore: typing
        ? queue.reduce(
            (sum, song) =>
              sum + FULL_POINTS + (song.eg === null ? 0 : BONUS_POINTS),
            0,
          )
        : undefined,
      durationMs: Date.now() - startedAt.current,
      meta: {
        mode: settings.mode,
        extras: settings.extras,
        clef: settings.clef,
        correct: played.filter((entry) => entry.correct).length,
        total: played.length,
      },
    });
    if (isRecord) {
      saveGameSettings("choraele", {
        ...settings,
        records: { ...records, [key]: score },
      });
    }
    setPhase("result");
  };

  const lastSong =
    played.length >= queue.length || (!typing && progress.lives <= 0);

  const next = () => {
    player.stop();
    if (lastSong) {
      finish();
      return;
    }
    setQuestion(
      newQuestion(queue[played.length]!, pool, settings, progress.step),
    );
  };

  const current = phase === "setup" ? 0 : phase === "play" ? 1 : 2;
  const frame = "mx-auto flex w-full max-w-5xl flex-col gap-4 md:gap-5";

  if (phase === "setup") {
    return (
      <div className={frame}>
        <GameStepIndicator steps={STEPS} current={current} />
        <SetupView
          settings={settings}
          records={records}
          onChange={changeSettings}
          onStart={start}
        />
      </div>
    );
  }

  if (phase === "result") {
    return (
      <div className={frame}>
        <GameStepIndicator steps={STEPS} current={current} />
        <ResultView
          score={score}
          played={played}
          newRecord={newRecord}
          record={records[recordKey(settings)] ?? score}
          onRetry={start}
          onSetup={goToSetup}
        />
      </div>
    );
  }

  if (!question) return null;
  const { song } = question;
  const solved = question.stage === "solved";
  const bars = solved ? song.bars : openingBars(song, question.shownBars);
  const position = solved ? played.length : played.length + 1;

  return (
    <div className={frame}>
      <GameStepIndicator steps={STEPS} current={current} />

      <GameBarSlot>
        <div className="text-ink dark:text-night-text flex items-center gap-2 text-xs font-bold tabular-nums sm:gap-3 sm:text-sm">
          {typing ? (
            <span>
              <span className="sr-only">Choral </span>
              {position}/{queue.length}
            </span>
          ) : (
            <span
              role="img"
              aria-label={`${progress.lives} von ${LIVES} Leben`}
              className="flex gap-0.5"
            >
              {Array.from({ length: LIVES }, (_, i) => (
                <Heart
                  key={i}
                  className={cn(
                    "h-4 w-4",
                    i < progress.lives ? "fill-current" : "opacity-40",
                  )}
                  aria-hidden
                />
              ))}
            </span>
          )}
          <span>
            {score}
            <span className="sr-only sm:not-sr-only"> Punkte</span>
          </span>
        </div>
      </GameBarSlot>

      {/* Ergebnis und Bonusfrage stehen über den Noten: Das ganze Lied kann lang sein. */}
      <div role="status" aria-live="polite" className="empty:hidden">
        {question.stage === "bonus" && (
          <p className="text-ink dark:text-night-text text-base font-bold md:text-lg">
            Richtig! +{question.points} Punkte.{" "}
            {question.bonusFor === "number"
              ? `Und welche EG-Nummer hat „${song.title}“?`
              : `Und wie heißt EG ${song.eg}?`}
          </p>
        )}
        {solved && (
          <>
            <p className="text-dark dark:text-night-muted text-sm font-bold md:text-base">
              {question.correct
                ? `Richtig! +${question.points} Punkte${question.bonus === "won" ? " mit Bonus" : question.bonus === "missed" ? ", leider ohne Bonus" : ""}`
                : "Leider nicht erkannt. Das war:"}
            </p>
            <h2 className="text-ink dark:text-night-text mt-1 text-xl font-bold md:text-2xl">
              {song.title}
              {song.eg !== null && ` (EG ${song.eg})`}
            </h2>
            <p className="text-dark dark:text-night-muted mt-1 text-sm">
              Melodie: {song.source}
              {song.sameMelody &&
                `. Auch zu ${song.sameMelody.map((entry) => `EG ${entry.eg}`).join(", ")}`}
            </p>
          </>
        )}
      </div>

      <MelodyStaffLoader
        bars={bars}
        musicKey={song.key}
        time={song.time}
        clef={settings.clef}
        complete={solved}
      />

      {question.stage === "guess" && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-ink dark:text-night-text text-sm font-bold">
            Jetzt {pointsFor(question.shownBars, question.wrongAttempts)} Punkte
          </p>
          <Button
            type="button"
            variant="outline"
            className="min-h-11"
            disabled={!hasMoreBars(song, question.shownBars)}
            onClick={() => {
              setQuestion({ ...question, shownBars: question.shownBars + 1 });
              inputRef.current?.focus();
            }}
          >
            Noch ein Takt
          </Button>
        </div>
      )}

      {!typing && question.stage === "guess" && (
        <div
          role="group"
          aria-label="Welcher Choral ist das?"
          className="grid grid-cols-1 gap-2 sm:grid-cols-2"
        >
          {question.options.map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() =>
                option.id === song.id
                  ? answeredRight(question, "number")
                  : solve(question, { correct: false, points: 0 })
              }
              className={cn(
                "border-rule text-ink hover:bg-rule/25 dark:border-night-rule dark:text-night-text dark:hover:bg-night-raised min-h-11 border px-3 py-2.5 text-left text-sm font-bold transition-colors md:text-base",
                GAME_FOCUS_RING,
              )}
            >
              {option.title}
            </button>
          ))}
        </div>
      )}

      {!typing && question.stage === "bonus" && (
        <div
          role="group"
          aria-label="EG-Nummer"
          className="grid grid-cols-2 gap-2 sm:grid-cols-4"
        >
          {question.numberOptions.map((number) => (
            <button
              key={number}
              type="button"
              onClick={() => answerBonus(number === song.eg)}
              className={cn(
                "border-rule text-ink hover:bg-rule/25 dark:border-night-rule dark:text-night-text dark:hover:bg-night-raised min-h-12 border px-3 py-2.5 text-lg font-bold tabular-nums transition-colors",
                GAME_FOCUS_RING,
              )}
            >
              EG {number}
            </button>
          ))}
        </div>
      )}

      {typing && !solved && (
        <form onSubmit={submitText} className="flex flex-col gap-2">
          <label
            htmlFor="choral-antwort"
            className="text-ink dark:text-night-text text-sm font-bold"
          >
            {question.stage === "guess"
              ? "Name oder EG-Nummer"
              : question.bonusFor === "number"
                ? "EG-Nummer"
                : "Name des Chorals"}
          </label>
          <div className="flex gap-2">
            <Input
              id="choral-antwort"
              ref={inputRef}
              value={text}
              onChange={(event) => setText(event.target.value)}
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="send"
              inputMode={question.bonusFor === "number" ? "numeric" : "text"}
              aria-describedby="choral-hinweis"
              className="min-h-12 flex-1 text-base md:text-lg"
            />
            <Button type="submit" size="lg" disabled={text.trim() === ""}>
              Prüfen
            </Button>
          </div>
          <p
            id="choral-hinweis"
            role="status"
            className="text-ink dark:text-night-text min-h-5 text-sm"
          >
            {question.message}
          </p>
        </form>
      )}

      <GameDock>
        {solved ? (
          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant="outline"
              size="lg"
              className="gap-2"
              onClick={() =>
                player.playing
                  ? player.stop()
                  : void player.play(
                      toneSequence(song, song.bars),
                      settings.clef === "bass",
                    )
              }
            >
              {player.playing ? (
                <Square className="h-5 w-5" aria-hidden />
              ) : (
                <Play className="h-5 w-5" aria-hidden />
              )}
              {player.playing ? "Stopp" : "Anhören"}
            </Button>
            <Button ref={nextRef} type="button" size="lg" onClick={next}>
              {lastSong ? "Zum Ergebnis" : "Weiter"}
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={goToSetup}
            >
              Abbrechen
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="lg"
              onClick={() =>
                question.stage === "bonus"
                  ? answerBonus(false)
                  : solve(question, { correct: false, points: 0 })
              }
            >
              Weiß ich nicht
            </Button>
          </div>
        )}
      </GameDock>
    </div>
  );
}
