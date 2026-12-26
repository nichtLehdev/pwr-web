"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { Heart, Play, Square } from "lucide-react";
import { Button } from "@/app/_components/ui/button";
import { Input } from "@/app/_components/ui/input";
import { cn } from "@/lib/utils";
import { GameBarSlot, GameDock } from "../../../_components/game-shell-context";
import { SoundToggle, useGameSounds } from "../../../_components/game-kit";
import { spawnBurst } from "../../../_components/note-burst";
import {
  LeaderboardView,
  RankedSummary,
  UnrankedNotice,
} from "../../../_components/ranked";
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
import { buildQueue, variantSettings, type SongPlay } from "../_lib/replay";
import {
  CHORALE_VARIANTS,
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
  type Progress,
} from "../_lib/round";
import type { Chorale, GameSettings } from "../_lib/types";
import { AnswerGrid } from "./answer-grid";
import { CountUp } from "./count-up";
import { ListenPanel } from "./listen-panel";
import { MelodyStaffLoader } from "./melody-staff-loader";
import { PracticeSetup } from "./practice-setup";
import { ResultView, type PlayedSong } from "./result-view";
import { SetupView } from "./setup-view";
import { useMelodyPlayer } from "./use-melody-player";
import { useRankedRun } from "./use-ranked-run";

/** Übungsrunde einer Chor-Challenge statt eines Laufs für die Bestenliste. */
export type Practice = {
  title: string;
  songs: readonly Chorale[];
  onFinish: (correctIds: string[]) => void;
  /** Steht im Ergebnis, wo sonst der Platz in der Bestenliste steht. */
  result: ReactNode;
};

type Phase = "setup" | "play" | "result" | "board";

type Question = {
  song: Chorale;
  options: Chorale[];
  numberOptions: number[];
  /** Stufe der Auswahl, mit der gefragt wurde. */
  step: number;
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
  /** Hinweis, wenn gerade mehr Antworten dazugekommen sind. */
  levelUp: boolean;
};

/** So lange bleibt die Auswahl nach dem Tippen stehen, damit man sieht, was stimmte. */
const VERDICT_MS = 700;

function newQuestion(
  song: Chorale,
  pool: Chorale[],
  settings: GameSettings,
  step: number,
  levelUp = false,
): Question {
  const choosing = settings.mode === "auswahl";
  return {
    song,
    options: choosing ? pickOptions(song, pool, step, Math.random) : [],
    numberOptions: choosing ? pickNumberOptions(song, pool, Math.random) : [],
    step,
    shownBars: OPENING_BARS,
    wrongAttempts: 0,
    stage: "guess",
    bonusFor: null,
    correct: false,
    points: 0,
    bonus: null,
    message: null,
    levelUp,
  };
}

export function ChoraleGame({ practice }: { practice?: Practice }) {
  const { recordResult } = useGameStats("choraele");
  const [stored, setStored] = useState<GameSettings>(DEFAULT_SETTINGS);
  const settings = useMemo<GameSettings>(
    () => (practice ? { ...stored, mode: "auswahl", extras: true } : stored),
    [practice, stored],
  );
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
  const inputRowRef = useRef<HTMLDivElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const player = useMelodyPlayer();
  const ranked = useRankedRun();
  /** Was beim laufenden Lied geraten wurde, für die Bestenliste. */
  const playRef = useRef<SongPlay>({ guesses: [], bonus: null });
  const sounds = useGameSounds();
  const playAreaRef = useRef<HTMLDivElement>(null);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const verdictTimer = useRef<number | null>(null);

  const clearVerdict = useCallback(() => {
    if (verdictTimer.current !== null)
      window.clearTimeout(verdictTimer.current);
    verdictTimer.current = null;
    setPickedId(null);
  }, []);
  useEffect(
    () => () => {
      if (verdictTimer.current !== null)
        window.clearTimeout(verdictTimer.current);
    },
    [],
  );

  const typing = settings.mode === "eintippen";
  const pool = useMemo(() => songPool(settings.extras), [settings.extras]);
  const score = played.reduce((sum, entry) => sum + entry.points, 0);
  /** Richtige Antworten am Stück bis jetzt. */
  const streak = played.reduce(
    (count, entry) => (entry.correct ? count + 1 : 0),
    0,
  );

  // Dieselben Takte behalten dieselbe Identität, sonst zeichnet jeder Tastendruck neu.
  const shownSong = question?.song;
  const shownBars = question?.shownBars ?? 0;
  const songSolved = question?.stage === "solved";
  const bars = useMemo(
    () =>
      !shownSong
        ? []
        : songSolved
          ? shownSong.bars
          : openingBars(shownSong, shownBars),
    [shownSong, shownBars, songSolved],
  );

  // Gespeichertes erst nach dem Mount lesen (SSR-sicher).
  useEffect(() => {
    const saved = readStored(loadGameState("choraele").settings);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setStored(saved.settings);
    setRecords(saved.records);
  }, []);

  const changeSettings = useCallback(
    (next: GameSettings) => {
      // Die Übungsrunde gibt Spielart und Lieder vor, das soll nicht hängen bleiben.
      const kept = practice
        ? { ...next, mode: stored.mode, extras: stored.extras }
        : next;
      setStored(kept);
      saveGameSettings("choraele", { ...kept, records });
    },
    [practice, records, stored],
  );

  // Fokus dorthin, wo es weitergeht: Eingabefeld oder „Weiter“.
  const stage = question?.stage;
  const songId = question?.song.id;
  useEffect(() => {
    if (phase !== "play") return;
    if (stage === "solved") nextRef.current?.focus();
    else if (typing) inputRef.current?.focus();
  }, [phase, stage, songId, typing]);

  /** Nur nach Gehör: der Anfang erklingt von selbst. */
  const playOpening = (opening: Chorale, count: number) => {
    void player.play(
      toneSequence(opening, openingBars(opening, count)),
      settings.clef === "bass",
    );
  };

  const start = async () => {
    if (settings.byEar) player.unlock();
    const songs = practice
      ? shuffle(practice.songs, Math.random)
      : buildQueue(settings, await ranked.begin(recordKey(settings)));
    playRef.current = { guesses: [], bonus: null };
    setQueue(songs);
    setPlayed([]);
    setProgress(START_PROGRESS);
    setNewRecord(false);
    setText("");
    setQuestion(newQuestion(songs[0]!, pool, settings, 0));
    startedAt.current = Date.now();
    setPhase("play");
    if (settings.byEar) playOpening(songs[0]!, OPENING_BARS);
  };

  const goToSetup = () => {
    player.stop();
    clearVerdict();
    ranked.cancel();
    setPhase("setup");
  };

  /** Notenwolke und Klang zu einer Antwort. */
  const react = (right: boolean, element: HTMLElement | null) => {
    player.stop();
    if (!right) {
      sounds.wrong();
      // Klasse kurz abnehmen, damit das Feld bei jedem Fehlversuch neu schüttelt.
      const row = inputRowRef.current;
      row?.classList.remove("spiel-shake");
      void row?.offsetWidth;
      row?.classList.add("spiel-shake");
      return;
    }
    sounds.correct(streak + 1);
    const area = playAreaRef.current;
    if (!area || !element) return;
    const to = area.getBoundingClientRect();
    const from = element.getBoundingClientRect();
    spawnBurst(
      area,
      from.left - to.left + from.width / 2,
      from.top - to.top + from.height / 2,
      6,
    );
  };

  /** Antwort kurz stehen lassen, dann geht es weiter. */
  const pick = (
    choice: { id: string; correct: boolean },
    button: HTMLElement,
    then: () => void,
  ) => {
    react(choice.correct, button);
    setPickedId(choice.id);
    verdictTimer.current = window.setTimeout(() => {
      clearVerdict();
      then();
    }, VERDICT_MS);
  };

  /** Lied abschließen: Auflösung zeigen und Punkte verbuchen. */
  const solve = (base: Question, change: Partial<Question>) => {
    player.stop();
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
    if (!typing && !practice) setProgress((p) => advance(p, done.correct));
    ranked.add(playRef.current);
    playRef.current = { guesses: [], bonus: null };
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
        const right = matchesNumber(text, question.song);
        playRef.current.bonus = text;
        react(right, inputRef.current);
        answerBonus(right);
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
      playRef.current.bonus = text;
      react(result.kind === "right", inputRef.current);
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
    playRef.current.guesses.push({ text, bars: question.shownBars });
    react(result.kind === "right", inputRef.current);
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
    const isRecord = !practice && score > (records[key] ?? 0);
    if (isRecord) {
      setRecords({ ...records, [key]: score });
      setNewRecord(true);
    }
    recordResult({
      score,
      maxScore:
        typing || practice
          ? queue.reduce(
              (sum, song) =>
                sum + FULL_POINTS + (song.eg === null ? 0 : BONUS_POINTS),
              0,
            )
          : undefined,
      durationMs: Date.now() - startedAt.current,
      meta: {
        ...(practice
          ? { kind: "free" }
          : {
              kind: "endless",
              reached: played.filter((entry) => entry.correct).length,
            }),
        mode: settings.mode,
        extras: settings.extras,
        byEar: settings.byEar,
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
    if (practice) {
      practice.onFinish(
        played.filter((entry) => entry.correct).map((entry) => entry.song.id),
      );
    } else {
      void ranked.finish(score);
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
    const upcoming = queue[played.length]!;
    if (settings.byEar) playOpening(upcoming, OPENING_BARS);
    setQuestion(
      newQuestion(
        upcoming,
        pool,
        settings,
        progress.step,
        question !== null && progress.step > question.step,
      ),
    );
  };

  const frame =
    "relative mx-auto flex w-full max-w-5xl flex-col gap-4 md:gap-5";

  if (phase === "setup" && practice) {
    return (
      <div className={frame}>
        <PracticeSetup
          title={practice.title}
          songs={practice.songs}
          settings={settings}
          onChange={changeSettings}
          onStart={() => void start()}
        />
      </div>
    );
  }

  if (phase === "setup") {
    return (
      <div className={frame}>
        <SetupView
          settings={settings}
          records={records}
          onChange={changeSettings}
          onStart={() => void start()}
          onOpenBoard={() => setPhase("board")}
          starting={ranked.starting}
        />
      </div>
    );
  }

  if (phase === "board") {
    return (
      <div className={frame}>
        <LeaderboardView
          game="choraele"
          variants={CHORALE_VARIANTS}
          variant={recordKey(settings)}
          onVariant={(id) => {
            const chosen = variantSettings(id);
            if (chosen) changeSettings({ ...settings, ...chosen });
          }}
          unit="Punkte"
          playLocked={null}
          onPlay={() => void start()}
          onBack={() => setPhase("setup")}
        />
      </div>
    );
  }

  if (phase === "result") {
    return (
      <div className={frame}>
        <ResultView
          score={score}
          played={played}
          newRecord={newRecord}
          allDone={!practice && !typing && played.length >= queue.length}
          record={practice ? 0 : (records[recordKey(settings)] ?? score)}
          ranking={
            practice
              ? practice.result
              : ranked.outcome && (
                  <RankedSummary
                    game="choraele"
                    variant={recordKey(settings)}
                    outcome={ranked.outcome}
                    unit="Punkte"
                  />
                )
          }
          onRetry={() => void start()}
          onSetup={goToSetup}
        />
      </div>
    );
  }

  if (!question) return null;
  const { song } = question;
  const solved = question.stage === "solved";
  const points = pointsFor(question.shownBars, question.wrongAttempts);
  const position = solved ? played.length : played.length + 1;

  return (
    <div className={frame} ref={playAreaRef}>
      <GameBarSlot>
        {settings.byEar && <SoundToggle />}
        <div className="text-ink dark:text-night-text flex items-center gap-2 text-xs font-bold tabular-nums sm:gap-3 sm:text-sm">
          {typing || practice ? (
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
                    i < progress.lives
                      ? "fill-red-600 text-red-600"
                      : "opacity-40",
                    solved &&
                      !question.correct &&
                      i === progress.lives &&
                      "choral-herz-weg fill-red-600 text-red-600",
                  )}
                  aria-hidden
                />
              ))}
            </span>
          )}
          <span>
            <CountUp value={score} />
            <span className="sr-only sm:not-sr-only"> Punkte</span>
          </span>
        </div>
      </GameBarSlot>

      <UnrankedNotice reason={ranked.unranked} />

      {/* Ergebnis und Bonusfrage stehen über den Noten: Das ganze Lied kann lang sein. */}
      <div role="status" aria-live="polite" className="empty:hidden">
        {question.stage === "bonus" && (
          <p className="choral-auftritt text-ink dark:text-night-text text-base font-bold md:text-lg">
            Richtig! +{question.points} Punkte.{" "}
            {question.bonusFor === "number"
              ? `Und welche EG-Nummer hat „${song.title}“?`
              : `Und wie heißt EG ${song.eg}?`}
          </p>
        )}
        {solved && (
          <div className="choral-auftritt">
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
          </div>
        )}
      </div>

      {settings.byEar && !solved ? (
        <ListenPanel
          playing={player.playing}
          bars={question.shownBars}
          onToggle={() =>
            player.playing
              ? player.stop()
              : playOpening(song, question.shownBars)
          }
        />
      ) : (
        <MelodyStaffLoader
          songId={song.id}
          activeNote={player.activeNote}
          bars={bars}
          musicKey={song.key}
          time={song.time}
          clef={settings.clef}
          complete={solved}
        />
      )}

      {question.stage === "guess" && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-ink dark:text-night-text text-sm font-bold">
            Jetzt{" "}
            <span
              key={points}
              className="spiel-stamp inline-block tabular-nums"
            >
              {points}
            </span>{" "}
            Punkte
            {question.levelUp && (
              <span className="spiel-tag spiel-stamp on-orange bg-primary text-ink ml-2 inline-block px-2 py-0.5">
                Jetzt {question.options.length} Antworten
              </span>
            )}
          </p>
          <Button
            type="button"
            variant="outline"
            className="min-h-11"
            disabled={
              pickedId !== null || !hasMoreBars(song, question.shownBars)
            }
            onClick={() => {
              setQuestion({ ...question, shownBars: question.shownBars + 1 });
              if (settings.byEar) playOpening(song, question.shownBars + 1);
              inputRef.current?.focus();
            }}
          >
            Noch ein Takt
          </Button>
        </div>
      )}

      {!typing && question.stage === "guess" && (
        <AnswerGrid
          key={`lied-${song.id}`}
          label="Welcher Choral ist das?"
          pickedId={pickedId}
          choices={question.options.map((option) => ({
            id: option.id,
            label: option.title,
            correct: option.id === song.id,
          }))}
          onPick={(choice, button) =>
            pick(choice, button, () => {
              playRef.current.guesses.push({
                text: choice.id,
                bars: question.shownBars,
              });
              if (choice.correct) answeredRight(question, "number");
              else solve(question, { correct: false, points: 0 });
            })
          }
        />
      )}

      {!typing && question.stage === "bonus" && (
        <AnswerGrid
          key={`nummer-${song.id}`}
          big
          label="EG-Nummer"
          pickedId={pickedId}
          choices={question.numberOptions.map((number) => ({
            id: String(number),
            label: `EG ${number}`,
            correct: number === song.eg,
          }))}
          onPick={(choice, button) =>
            pick(choice, button, () => {
              playRef.current.bonus = choice.id;
              answerBonus(choice.correct);
            })
          }
        />
      )}

      {typing && !solved && (
        <form
          onSubmit={submitText}
          className="choral-auftritt flex flex-col gap-2"
        >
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
          <div className="flex gap-2" ref={inputRowRef}>
            <Input
              id="choral-antwort"
              ref={inputRef}
              value={text}
              onChange={(event) => setText(event.target.value)}
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              maxLength={200}
              enterKeyHint="send"
              inputMode={question.bonusFor === "number" ? "numeric" : "text"}
              aria-describedby="choral-hinweis"
              className="min-h-12 flex-1 text-base md:text-lg"
            />
            <Button
              type="submit"
              size="lg"
              className="spiel-action"
              disabled={text.trim() === ""}
            >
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
            <Button
              ref={nextRef}
              type="button"
              size="lg"
              className="spiel-action"
              onClick={next}
            >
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
              variant="outline"
              size="lg"
              disabled={pickedId !== null}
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
