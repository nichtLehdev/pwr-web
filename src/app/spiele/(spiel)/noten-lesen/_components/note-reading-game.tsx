"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  Settings2,
  X,
  SlidersHorizontal,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { api } from "@/trpc/react";
import { Button } from "@/app/_components/ui/button";
import { NoteSetLibrary } from "../../../_components/note-set-library";
import { PathResult } from "../../../_components/path-result";
import {
  FreePractice,
  LeaveRunButton,
  PathChoice,
  PathScreen,
  ModeButtons,
  useDailyDone,
} from "../../../_components/path-screen";
import { usePathState } from "../../../_lib/use-path-state";
import { CalendarDays, Infinity as InfinityIcon, Medal } from "lucide-react";
import {
  DAILY_AFTER_SECTION,
  ENDLESS_AFTER_SECTION,
  sectionFinished,
} from "../../../_lib/learning-path";

import { gameInstruments } from "../../../_lib/profiles/options";
import { activeProfileInstruments } from "../../../_lib/profiles/scope";
import { buildNotenRun, NOTEN_PATH, type NotenRun } from "../_lib/path-stages";
import {
  ENDLESS_REPORT_EVERY,
  NOTE_TIME_MS,
  type EndlessAnswer,
} from "../../../_lib/endless-rules";
import { activeProfileId } from "../../../_lib/profiles/scope";
import {
  LeaderboardView,
  RANKED_MUTATION,
  RankedResult,
  UNRANKED_NO_PROFILE,
  UnrankedNotice,
  unrankedReason,
  type RankedOutcome,
} from "../../../_components/ranked";
import { loadWeak, markDailyDone, saveWeak } from "../../../_lib/daily";
import { DAILY_ID, runKindOf } from "../../../_lib/learning-path";
import { GAME_FOCUS_RING } from "../../../_lib/focus-ring";
import { toNoteSetSummary, type NoteSetSummary } from "../../../_lib/note-sets";
import {
  DIFFICULTY_LABELS,
  DIFFICULTY_ORDER,
  fixedLearningClef,
  hidesInstrumentForDifficulty,
  INSTRUMENTS,
  isChromaticDifficulty,
  STORAGE_INSTRUMENT_KEY,
  STORAGE_SETTINGS_KEY,
  type ClefKind,
  type DifficultyId,
  type GameModeId,
  type InstrumentId,
  type WrittenPitch,
} from "../_lib/types";
import { clefForInstrument, pitchKey } from "../_lib/ranges";
import {
  answerLabelForPitch,
  labelsMatchAnswer,
  writtenPitchToMidi,
} from "../_lib/pitch";
import {
  answerLayoutForPitches,
  buildAnswerLabels,
  buildAnswerLabelsForLayout,
  pickPitchFromPool,
  pickRandomPitch,
  recordCorrect,
  recordMiss,
  type AnswerLayout,
  type MissTracker,
} from "../_lib/note-generator";
import { describeWrittenNote } from "../_lib/staff-description";
import {
  desktopAnswerShortcutsActive,
  keyboardEventToOptionIndex,
  keyboardTargetAllowsShortcuts,
} from "../_lib/answer-keyboard";
import {
  randomAdvancedKeySpec,
  STAFF_LAYOUT_EXPLICIT,
  type StaffAccidentalLayout,
} from "../_lib/staff-accidental-layout";
import {
  GameHead,
  GameStatus,
  LessonFeedback,
  useGameSounds,
  useLessonHearts,
} from "../../../_components/game-kit";
import { praiseFor } from "../../../_lib/rewards";
import { GameBarSlot, GameDock } from "../../../_components/game-shell-context";
import { useGameStats } from "../../../_lib/stats/use-game-stats";
import { InstrumentSelector } from "./instrument-selector";
import { StaffDisplay, type StaffFlash } from "./staff-display-loader";
import { AnswerButtons } from "./answer-buttons";
import { ScoreBar } from "./score-bar";
import {
  NoteReadingResultView,
  type MissedNote,
  type NoteReadingResult,
} from "./result-view";

const NEXT_MS = 800;
/** Quiz: kurze Fehleranzeige, der Timer treibt das Tempo. */
/** Die Erklärung steht im Band und muss sich in Ruhe lesen lassen. */
const WRONG_MS = 3500;
/** Endlos: mehr Zeit, die Erklärung zur falschen Antwort zu lesen. */
const ENDLESS_WRONG_MS = 2600;
/** Quiz: Sekunden pro Note — mehr Zeit für die Wechsel-Schlüssel-Stufen. */
const QUIZ_NOTE_SECONDS: Record<DifficultyId, number> = {
  beginner: 6,
  intermediate: 6,
  alto_beginner: 6,
  alto_intermediate: 6,
  tenor_beginner: 6,
  tenor_intermediate: 6,
  advanced: 6,
  expert: 8,
  hardcore: 8,
};
/** Eigenes Set: fester Wert — Pools sind beliebig, 8 s tragen auch 12er-Raster. */
const CUSTOM_QUIZ_NOTE_SECONDS = 8;
const QUIZ_ROUND_LEN = 15;
const HEARTS_EMPTY_DELAY_MS = 900;

type Phase = "setup" | "play" | "result" | "board";
type LessonOutcome = { percent: number; passed: boolean };

/** Persistierter Verweis auf ein eigenes Set (Name nur für die „Lädt …“-Kachel). */
type StoredCustomSet = { publicId: string; name: string };

type StoredSettings = {
  instrument: InstrumentId;
  mode: GameModeId;
  /** Preset-Stufe; bei aktivem eigenem Set steht im Blob "custom". */
  difficulty: DifficultyId;
  customSet: StoredCustomSet;
};

/** Noch nicht aufgelöstes Set (aus Blob oder Deep-Link `?set=`). */
type PendingCustomSet = {
  publicId: string;
  name: string | null;
  fromLink: boolean;
};

function isInstrumentId(v: unknown): v is InstrumentId {
  return typeof v === "string" && INSTRUMENTS.some((i) => i.id === v);
}

function isGameModeId(v: unknown): v is GameModeId {
  return v === "learn" || v === "quiz" || v === "endless";
}

function isDifficultyId(v: unknown): v is DifficultyId {
  return typeof v === "string" && DIFFICULTY_ORDER.includes(v as DifficultyId);
}

/** Defensiv: `customSet` aus dem Blob nur mit brauchbaren Strings übernehmen. */
function parseStoredCustomSet(raw: unknown): StoredCustomSet | null {
  if (!raw || typeof raw !== "object") return null;
  const { publicId, name } = raw as Record<string, unknown>;
  if (typeof publicId !== "string" || publicId.trim() === "") return null;
  return {
    publicId: publicId.trim(),
    name: typeof name === "string" ? name : "",
  };
}

/** Ein JSON-Blob; migriert den alten Instrument-Key (inkl. trumpet_bb → trumpet_c). */
function readStoredSettings(): Partial<StoredSettings> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(STORAGE_SETTINGS_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return {};
      const o = parsed as Record<string, unknown>;
      const out: Partial<StoredSettings> = {};
      const ins = o.instrument === "trumpet_bb" ? "trumpet_c" : o.instrument;
      if (isInstrumentId(ins)) out.instrument = ins;
      if (isGameModeId(o.mode)) out.mode = o.mode;
      if (isDifficultyId(o.difficulty)) out.difficulty = o.difficulty;
      if (o.difficulty === "custom") {
        const customSet = parseStoredCustomSet(o.customSet);
        if (customSet) out.customSet = customSet;
      }
      return out;
    }
    const legacy = localStorage.getItem(STORAGE_INSTRUMENT_KEY);
    if (!legacy) return {};
    const migrated = legacy === "trumpet_bb" ? "trumpet_c" : legacy;
    return isInstrumentId(migrated) ? { instrument: migrated } : {};
  } catch {
    return {};
  }
}

/** Endlos ohne Server: zufällig, nie zweimal derselbe Ton hintereinander. */
function pickLocal(
  pool: readonly WrittenPitch[],
  count: number,
): WrittenPitch[] {
  const out: WrittenPitch[] = [];
  for (let i = 0; i < count; i++) {
    const options = pool.filter((p) => p !== out.at(-1));
    out.push(options[Math.floor(Math.random() * options.length)]!);
  }
  return out;
}

export function NoteReadingGame() {
  const { aggregates, recordResult } = useGameStats("noten-lesen");
  const { correct: soundCorrect, wrong: soundWrong } = useGameSounds();
  const [instrument, setInstrument] = useState<InstrumentId>("trumpet_c");
  const [freeMode, setMode] = useState<GameModeId>("learn");
  /** Eine Stufe oder Challenge des Lernpfads läuft; sonst gilt das freie Üben. */
  const [lesson, setLesson] = useState<NotenRun | null>(null);
  const lessonRef = useRef<NotenRun | null>(null);
  const mode: GameModeId = lesson ? "quiz" : freeMode;
  const pathState = usePathState(NOTEN_PATH, `noten-lesen.${instrument}`);
  const [outcome, setOutcome] = useState<LessonOutcome | null>(null);
  const [rankedOutcome, setRankedOutcome] = useState<RankedOutcome | null>(
    null,
  );
  /** Warum der laufende Endlos-Lauf nicht in die Liste kommt; `null`, wenn er zählt. */
  const [unranked, setUnranked] = useState<string | null>(null);
  const unrankedRef = useRef<string | null>(null);
  useEffect(() => {
    unrankedRef.current = unranked;
  }, [unranked]);
  /** Laufender Bestenlisten-Lauf: Warteschlange vom Server und noch nicht gemeldete Antworten. */
  const rankedRef = useRef<{
    runId: string;
    profileId: string;
    queue: WrittenPitch[];
    index: number;
    reported: number;
    buffer: EndlessAnswer[];
    sending: Promise<void> | null;
    invalid: string | null;
    local: boolean;
    pool: WrittenPitch[];
  } | null>(null);
  const shownAtRef = useRef(0);
  const finishRankedRef = useRef<() => Promise<void>>(async () => undefined);
  const startRankedRun = api.gameEndless.start.useMutation(RANKED_MUTATION);
  const reportRanked = api.gameEndless.report.useMutation(RANKED_MUTATION);
  const [freeOpen, setFreeOpen] = useState(false);
  /* Bleibt auch bei aktivem eigenem Set die zuletzt gewählte Preset-Stufe —
   * „Entfernen“ fällt genau dorthin zurück. */
  const [difficulty, setDifficulty] = useState<DifficultyId>("beginner");
  const [phase, setPhase] = useState<Phase>("setup");
  const dailyDone = useDailyDone("noten-lesen", phase);
  const endlessLocked = sectionFinished(
    NOTEN_PATH,
    ENDLESS_AFTER_SECTION,
    pathState.progress,
  )
    ? null
    : "Schaff erst Abschnitt 3";
  const [hydrated, setHydrated] = useState(false);

  /** Aktives eigenes Notenset (Custom-Schwierigkeit). */
  const [customSet, setCustomSet] = useState<NoteSetSummary | null>(null);
  /** Persistiertes/verlinktes Set, das noch per byPublicId aufgelöst wird. */
  const [pendingSet, setPendingSet] = useState<PendingCustomSet | null>(null);
  const [customNotice, setCustomNotice] = useState<string | null>(null);
  const [libraryOpen, setLibraryOpen] = useState(false);

  const [pitch, setPitch] = useState<WrittenPitch | null>(null);
  const [options, setOptions] = useState<string[]>([]);
  const lastMidiRef = useRef<number | null>(null);
  const [flash, setFlash] = useState<StaffFlash>("none");
  const [learnLine, setLearnLine] = useState<string | null>(null);
  const [answerLocked, setAnswerLocked] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const [awaitingNext, setAwaitingNext] = useState(false);
  const awaitingNextRef = useRef(false);

  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizCorrect, setQuizCorrect] = useState(0);
  const [quizSecondsLeft, setQuizSecondsLeft] = useState<number | null>(null);

  const quizCorrectRef = useRef(0);
  const quizIndexRef = useRef(0);
  const bestStreakRoundRef = useRef(0);
  const streakRef = useRef(0);
  /** Nur neu rendern, wenn sich die angezeigte Zehntelsekunde ändert. */
  const lastShownTenthRef = useRef<number | null>(null);
  /** Session-Adaptivität: verfehlte Töne öfter ziehen (siehe MissTracker). */
  const missTrackerRef = useRef<MissTracker>(new Map());
  /** Im Quiz verpasste Noten für die Auswertung (dedupliziert). */
  const missedNotesRef = useRef<Map<string, MissedNote>>(new Map());

  const [roundResult, setRoundResult] = useState<NoteReadingResult | null>(
    null,
  );
  const [setupOpen, setSetupOpen] = useState(false);
  const [staffAccidentalLayout, setStaffAccidentalLayout] =
    useState<StaffAccidentalLayout>(STAFF_LAYOUT_EXPLICIT);

  const timersRef = useRef<number[]>([]);
  const tickRafRef = useRef<number | null>(null);
  const quizDeadlineRef = useRef<number | null>(null);
  const pitchRef = useRef<WrittenPitch | null>(null);

  const instrumentClef = useMemo(
    () => clefForInstrument(instrument),
    [instrument],
  );
  const [playClef, setPlayClef] = useState<ClefKind>("treble");
  const learnClef = fixedLearningClef(difficulty);
  /* Eigenes Set: dessen Schlüssel schlägt den instrumentabhängigen. */
  const clef: ClefKind = lesson
    ? lesson.clef
    : customSet
      ? customSet.clef
      : difficulty === "expert" || difficulty === "hardcore"
        ? playClef
        : (learnClef ?? instrumentClef);

  /* Eigenes Set: 12er-Raster, sobald irgendein Ton ein Vorzeichen trägt. */
  const answerLayout: AnswerLayout = lesson
    ? answerLayoutForPitches(lesson.pitches)
    : customSet
      ? answerLayoutForPitches(customSet.pitches)
      : isChromaticDifficulty(difficulty)
        ? "chromatic"
        : "diatonic";

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    if (tickRafRef.current != null) {
      cancelAnimationFrame(tickRafRef.current);
      tickRafRef.current = null;
    }
    quizDeadlineRef.current = null;
  }, []);

  useEffect(() => () => clearTimers(), [clearTimers]);

  useEffect(() => {
    streakRef.current = streak;
  }, [streak]);

  useEffect(() => {
    pitchRef.current = pitch;
  }, [pitch]);

  useEffect(() => {
    const stored = readStoredSettings();

    /* `?set=CODE` ohne useSearchParams (keine Suspense-Boundary nötig); sofort
     * entfernen, damit ein Reload die Aktivierung nicht wiederholt. */
    let pending: PendingCustomSet | null = null;
    try {
      const params = new URLSearchParams(window.location.search);
      const code = params.get("set");
      if (code != null) {
        const trimmed = code.trim();
        if (trimmed !== "") {
          pending = { publicId: trimmed, name: null, fromLink: true };
        }
        params.delete("set");
        const qs = params.toString();
        window.history.replaceState(
          null,
          "",
          window.location.pathname +
            (qs ? `?${qs}` : "") +
            window.location.hash,
        );
      }
    } catch {
      /* ignore */
    }
    if (!pending && stored.customSet) {
      pending = {
        publicId: stored.customSet.publicId,
        name: stored.customSet.name,
        fromLink: false,
      };
    }

    queueMicrotask(() => {
      const fromProfile = gameInstruments(activeProfileInstruments(), "noten");
      const instrumentChoice =
        fromProfile.length > 0 &&
        !(
          stored.instrument &&
          (fromProfile as readonly string[]).includes(stored.instrument)
        )
          ? fromProfile[0]
          : stored.instrument;
      if (instrumentChoice) setInstrument(instrumentChoice);
      if (stored.mode) setMode(stored.mode);
      if (stored.difficulty) setDifficulty(stored.difficulty);
      if (pending) setPendingSet(pending);
      setHydrated(true);
    });
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    /* Solange ein Set aufgelöst wird, nichts schreiben — sonst würde der
     * gespeicherte customSet-Verweis vorzeitig überschrieben. */
    if (pendingSet) return;
    try {
      localStorage.setItem(
        STORAGE_SETTINGS_KEY,
        JSON.stringify({
          instrument,
          mode: freeMode,
          difficulty: customSet ? "custom" : difficulty,
          ...(customSet
            ? {
                customSet: {
                  publicId: customSet.publicId,
                  name: customSet.name,
                },
              }
            : {}),
        }),
      );
      localStorage.removeItem(STORAGE_INSTRUMENT_KEY);
    } catch {
      /* ignore */
    }
  }, [hydrated, instrument, freeMode, difficulty, customSet, pendingSet]);

  useEffect(() => {
    // Ein Link auf ein Set gehört ins freie Üben.
    if (pendingSet?.fromLink) queueMicrotask(() => setFreeOpen(true));
  }, [pendingSet]);

  /* Persistiertes oder verlinktes Set auflösen; NOT_FOUND fällt mit Hinweis
   * auf die Preset-Stufe zurück. */
  const pendingQuery = api.noteSets.byPublicId.useQuery(
    { publicId: pendingSet?.publicId ?? "" },
    {
      enabled: pendingSet != null,
      retry: (failureCount, error) => {
        const code = error.data?.code;
        if (code === "NOT_FOUND" || code === "BAD_REQUEST") return false;
        return failureCount < 2;
      },
    },
  );
  const recordUse = api.noteSets.recordUse.useMutation();
  const recordUseMutate = recordUse.mutate;

  useEffect(() => {
    if (!pendingSet) return;
    if (pendingQuery.data) {
      const summary = toNoteSetSummary(pendingQuery.data);
      if (summary && summary.pitches.length >= 2) {
        setCustomSet(summary);
        setCustomNotice(null);
        /* Nur beim Deep-Link zählen — die Bibliothek zählt selbst. */
        if (pendingSet.fromLink) {
          recordUseMutate({ publicId: summary.publicId });
        }
      } else {
        setCustomNotice(
          pendingSet.fromLink
            ? "Dieses Notenset wurde nicht gefunden."
            : "Das gespeicherte Set gibt es nicht mehr.",
        );
      }
      setPendingSet(null);
      return;
    }
    if (pendingQuery.isError) {
      const code = pendingQuery.error.data?.code;
      const gone = code === "NOT_FOUND" || code === "BAD_REQUEST";
      setCustomNotice(
        gone
          ? pendingSet.fromLink
            ? "Dieses Notenset wurde nicht gefunden."
            : "Das gespeicherte Set gibt es nicht mehr."
          : "Das Notenset konnte nicht geladen werden.",
      );
      setPendingSet(null);
    }
  }, [
    pendingSet,
    pendingQuery.data,
    pendingQuery.isError,
    pendingQuery.error,
    recordUseMutate,
  ]);

  /* VexFlow und Notenfonts schon im Setup laden, damit die erste Quiz-Frage keine Zeit verliert. */
  useEffect(() => {
    if (phase !== "setup") return;
    void import("./staff-display").then((m) => m.preloadStaffFonts());
  }, [phase]);

  const spawnNote = useCallback(() => {
    let p: WrittenPitch;
    const ranked = rankedRef.current;
    const pool = lessonRef.current?.pitches ?? customSet?.pitches;
    if (ranked) {
      p = ranked.queue[ranked.index] ?? ranked.queue.at(-1)!;
      setStaffAccidentalLayout(STAFF_LAYOUT_EXPLICIT);
      setOptions(buildAnswerLabelsForLayout(p, "diatonic"));
    } else if (pool) {
      /* Eigenes Set: Pool und Schlüssel kommen aus dem Set; Vorzeichen
       * immer explizit an der Note (keine zufälligen Tonarten). */
      p = pickPitchFromPool(pool, lastMidiRef.current, {
        missCounts: missTrackerRef.current,
      });
      setStaffAccidentalLayout(STAFF_LAYOUT_EXPLICIT);
      setOptions(buildAnswerLabelsForLayout(p, answerLayoutForPitches(pool)));
    } else {
      /* Schlüssel ZUERST ziehen — der Ton kommt dann aus dem (bei
       * Experte/Hardcore geklemmten) Pool dieses Schlüssels. */
      let clefForNote: ClefKind = clefForInstrument(instrument);
      const learn = fixedLearningClef(difficulty);
      if (learn != null) {
        clefForNote = learn;
      } else if (difficulty === "expert") {
        clefForNote = Math.random() < 0.5 ? "treble" : "bass";
      } else if (difficulty === "hardcore") {
        const hardcoreClefs: ClefKind[] = ["treble", "alto", "tenor", "bass"];
        clefForNote =
          hardcoreClefs[Math.floor(Math.random() * hardcoreClefs.length)]!;
      }
      if (difficulty === "expert" || difficulty === "hardcore") {
        setPlayClef(clefForNote);
      }

      p = pickRandomPitch(instrument, difficulty, lastMidiRef.current, {
        clef: clefForNote,
        missCounts: missTrackerRef.current,
      });
      if (isChromaticDifficulty(difficulty)) {
        setStaffAccidentalLayout(
          Math.random() < 0.5
            ? { kind: "keySignature", keySpec: randomAdvancedKeySpec() }
            : STAFF_LAYOUT_EXPLICIT,
        );
      } else {
        setStaffAccidentalLayout(STAFF_LAYOUT_EXPLICIT);
      }
      setOptions(buildAnswerLabels(p, difficulty));
    }
    lastMidiRef.current = writtenPitchToMidi(p);
    pitchRef.current = p;
    setPitch(p);
    setFlash("none");
    setLearnLine(null);
    setPicked(null);
    setAnswerLocked(false);
    setAwaitingNext(false);
    awaitingNextRef.current = false;
    shownAtRef.current = performance.now();
    if (ranked) {
      const secs = NOTE_TIME_MS / 1000;
      quizDeadlineRef.current = performance.now() + NOTE_TIME_MS;
      lastShownTenthRef.current = secs * 10;
      setQuizSecondsLeft(secs);
    } else if (mode === "quiz" && !lessonRef.current) {
      const secs = customSet
        ? CUSTOM_QUIZ_NOTE_SECONDS
        : QUIZ_NOTE_SECONDS[difficulty];
      quizDeadlineRef.current = performance.now() + secs * 1000;
      lastShownTenthRef.current = secs * 10;
      setQuizSecondsLeft(secs);
    } else {
      quizDeadlineRef.current = null;
      setQuizSecondsLeft(null);
    }
  }, [instrument, difficulty, mode, customSet]);

  const goToQuizResult = useCallback(
    (completed: boolean = true) => {
      clearTimers();
      const active = lessonRef.current;
      if (active?.ranked) {
        void finishRankedRef.current();
        return;
      }
      const total = active?.total ?? QUIZ_ROUND_LEN;
      if (active) {
        const percent = Math.round((100 * quizCorrectRef.current) / total);
        const { passed } = active.daily
          ? { passed: false }
          : pathState.record(active.id, { percent, completed });
        if (active.daily) markDailyDone("noten-lesen");
        saveWeak(`noten-lesen.${instrument}`, missTrackerRef.current);
        setOutcome({ percent, passed });
      }
      setRoundResult({
        correct: quizCorrectRef.current,
        total,
        bestStreakRound: bestStreakRoundRef.current,
        missed: [...missedNotesRef.current.values()],
      });
      recordResult({
        score: quizCorrectRef.current,
        maxScore: total,
        streak: bestStreakRoundRef.current,
        meta: active
          ? {
              instrument,
              stage: active.id,
              kind: runKindOf(NOTEN_PATH, active.id),
              passed:
                active.challengeSection !== null &&
                quizCorrectRef.current / total >= 0.7 &&
                completed,
            }
          : { instrument, difficulty, mode, kind: "free" },
      });
      setPhase("result");
    },
    [clearTimers, pathState, recordResult, instrument, difficulty, mode],
  );

  /** Gesammelte Antworten melden; der Server legt neue Noten nach. */
  const flushRanked = useCallback(async () => {
    const ranked = rankedRef.current;
    if (!ranked || ranked.buffer.length === 0 || ranked.invalid) return;
    if (ranked.sending) await ranked.sending;
    const answers = ranked.buffer.splice(0);
    const fromIndex = ranked.reported;
    ranked.reported += answers.length;
    ranked.sending = reportRanked
      .mutateAsync({
        profileId: ranked.profileId,
        runId: ranked.runId,
        fromIndex,
        answers,
      })
      .then((result) => {
        if (result.status === "running") ranked.queue.push(...result.pitches);
        else if (result.status === "invalid") ranked.invalid = result.reason;
        else setRankedOutcome(result);
      })
      .catch(() => {
        setUnranked(
          "Die Verbindung ist weg. Dieser Lauf zählt nicht für die Bestenliste.",
        );
        ranked.invalid =
          "Die Verbindung ist abgerissen. Dieser Lauf zählt leider nicht.";
      })
      .finally(() => {
        ranked.sending = null;
      });
    await ranked.sending;
  }, [reportRanked]);

  const finishRanked = useCallback(async () => {
    const ranked = rankedRef.current;
    if (!ranked) return;
    if (ranked.local) {
      setRankedOutcome({
        status: "unranked",
        score: quizCorrectRef.current,
        reason: unrankedRef.current ?? UNRANKED_NO_PROFILE,
      });
      setPhase("result");
      return;
    }
    await flushRanked();
    if (ranked.sending) await ranked.sending;
    if (ranked.invalid)
      setRankedOutcome({ status: "invalid", reason: ranked.invalid });
    recordResult({
      score: quizCorrectRef.current,
      streak: bestStreakRoundRef.current,
      meta: { instrument, kind: "endless", reached: quizCorrectRef.current },
    });
    setPhase("result");
  }, [flushRanked, recordResult, instrument]);
  useEffect(() => {
    finishRankedRef.current = finishRanked;
  });

  /** Antwort für den Server merken; alle zehn wird gemeldet. */
  const noteRankedAnswer = useCallback(
    (label: string | null) => {
      const ranked = rankedRef.current;
      if (!ranked) return;
      ranked.buffer.push({
        label,
        ms: Math.round(performance.now() - shownAtRef.current),
      });
      ranked.index++;
      if (ranked.local) {
        ranked.buffer.length = 0;
        if (ranked.queue.length - ranked.index < 10) {
          ranked.queue.push(...pickLocal(ranked.pool, 20));
        }
        return;
      }
      if (ranked.buffer.length >= ENDLESS_REPORT_EVERY) void flushRanked();
    },
    [flushRanked],
  );

  const scheduleAfter = useCallback((ms: number, fn: () => void) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
  }, []);

  // Letztes Herz weg: Das Urteil noch kurz zeigen, dann endet die Lektion.
  const {
    hearts,
    lose: loseHeart,
    reset: resetHearts,
  } = useLessonHearts(() =>
    scheduleAfter(HEARTS_EMPTY_DELAY_MS, () => goToQuizResult(false)),
  );

  const advanceAfterAnswer = useCallback(
    (wasCorrect: boolean) => {
      if (mode === "learn") {
        /* Lernen: Note + Erklärung bleiben stehen, bis „Weiter“ kommt. */
        awaitingNextRef.current = true;
        setAwaitingNext(true);
        return;
      }

      if (mode === "quiz") {
        scheduleAfter(wasCorrect ? NEXT_MS : WRONG_MS, () => {
          const nextIdx = quizIndexRef.current + 1;
          if (nextIdx >= (lessonRef.current?.total ?? QUIZ_ROUND_LEN)) {
            goToQuizResult();
            return;
          }
          quizIndexRef.current = nextIdx;
          setQuizIndex(nextIdx);
          spawnNote();
        });
        return;
      }

      scheduleAfter(wasCorrect ? NEXT_MS : ENDLESS_WRONG_MS, () => {
        spawnNote();
      });
    },
    [mode, scheduleAfter, spawnNote, goToQuizResult],
  );

  const recordQuizMiss = useCallback(
    (p: WrittenPitch, clefForNote: ClefKind) => {
      const label = answerLabelForPitch(p);
      const description = describeWrittenNote(p, clefForNote);
      missedNotesRef.current.set(`${label}|${description}`, {
        label,
        description,
      });
    },
    [],
  );

  const handleTimeout = useCallback(() => {
    const p = pitchRef.current;
    if (!p || answerLocked) return;
    setAnswerLocked(true);
    setFlash("wrong");
    setStreak(0);
    streakRef.current = 0;
    recordMiss(missTrackerRef.current, pitchKey(p));
    noteRankedAnswer(null);
    if (mode === "quiz") {
      recordQuizMiss(p, clef);
      loseHeart.current();
    }
    setLearnLine(
      `Zeit abgelaufen — richtig wäre: ${answerLabelForPitch(p)}. ${describeWrittenNote(p, clef)}`,
    );
    advanceAfterAnswer(false);
  }, [
    loseHeart,
    answerLocked,
    clef,
    mode,
    recordQuizMiss,
    advanceAfterAnswer,
    noteRankedAnswer,
  ]);

  useEffect(() => {
    if (
      phase !== "play" ||
      mode !== "quiz" ||
      !quizDeadlineRef.current ||
      answerLocked
    ) {
      if (tickRafRef.current != null) {
        cancelAnimationFrame(tickRafRef.current);
        tickRafRef.current = null;
      }
      return;
    }

    const tick = () => {
      const d = quizDeadlineRef.current;
      if (!d) {
        tickRafRef.current = null;
        return;
      }
      const left = Math.max(0, (d - performance.now()) / 1000);
      /* Nur bei geänderter Zehntelsekunde setzen, sonst rendert der Baum mit 60 fps. */
      const tenth = Math.ceil(left * 10);
      if (tenth !== lastShownTenthRef.current) {
        lastShownTenthRef.current = tenth;
        setQuizSecondsLeft(left);
      }
      if (left <= 0) {
        quizDeadlineRef.current = null;
        if (tickRafRef.current != null) {
          cancelAnimationFrame(tickRafRef.current);
          tickRafRef.current = null;
        }
        handleTimeout();
        return;
      }
      tickRafRef.current = requestAnimationFrame(tick);
    };
    tickRafRef.current = requestAnimationFrame(tick);
    return () => {
      if (tickRafRef.current != null) {
        cancelAnimationFrame(tickRafRef.current);
        tickRafRef.current = null;
      }
    };
  }, [phase, mode, pitch, answerLocked, handleTimeout]);

  const startGame = useCallback(() => {
    resetHearts.current();
    clearTimers();
    setPhase("play");
    setStreak(0);
    streakRef.current = 0;
    setQuizIndex(0);
    quizIndexRef.current = 0;
    setQuizCorrect(0);
    quizCorrectRef.current = 0;
    bestStreakRoundRef.current = 0;
    lastMidiRef.current = null;
    missedNotesRef.current = new Map();
    spawnNote();
  }, [resetHearts, clearTimers, spawnNote]);

  const beginEndless = useCallback(
    (pitches: WrittenPitch[]) => {
      const lessonRun: NotenRun = {
        id: "ranked",
        pitches: pitches,
        clef: clefForInstrument(instrument),
        total: Number.POSITIVE_INFINITY,
        challengeSection: null,
        daily: false,
        ranked: true,
      };
      lessonRef.current = lessonRun;
      setLesson(lessonRun);
      setRankedOutcome(null);
      setOutcome(null);
      setRoundResult(null);
      startGame();
    },
    [instrument, startGame],
  );

  const startRanked = useCallback(async () => {
    const profileId = activeProfileId();
    // Ohne Profil oder Netz läuft Endlos auf dem Gerät und zählt nicht für die Liste.
    const local = (reason: string) => {
      setUnranked(reason);
      const pool = buildNotenRun("alle-naturtoene", instrument).pitches;
      rankedRef.current = {
        runId: "",
        profileId: "",
        queue: pickLocal(pool, 40),
        index: 0,
        reported: 0,
        buffer: [],
        sending: null,
        invalid: null,
        local: true,
        pool,
      };
      return { pitches: rankedRef.current.queue };
    };
    try {
      if (!profileId) throw new Error("ohne Profil");
      setUnranked(null);
      const run = await startRankedRun.mutateAsync({
        profileId,
        game: "noten-lesen",
        variant: instrument,
      });
      rankedRef.current = {
        runId: run.runId,
        profileId,
        queue: run.pitches,
        index: 0,
        reported: 0,
        buffer: [],
        sending: null,
        invalid: null,
        local: false,
        pool: [],
      };
      beginEndless(run.pitches);
    } catch {
      const run = local(unrankedReason(Boolean(profileId)));
      beginEndless(run.pitches);
    }
  }, [beginEndless, instrument, startRankedRun]);

  const startLesson = useCallback(
    (id: string) => {
      rankedRef.current = null;
      const run = buildNotenRun(id, instrument, pathState.progress);
      // Verfehlte Töne aus früheren Tagen kommen öfter dran.
      missTrackerRef.current = loadWeak(`noten-lesen.${instrument}`);
      lessonRef.current = run;
      setLesson(run);
      setOutcome(null);
      setRoundResult(null);
      pathState.clearCelebration();
      startGame();
    },
    [instrument, pathState, startGame],
  );

  const startFree = useCallback(() => {
    rankedRef.current = null;
    lessonRef.current = null;
    setLesson(null);
    setOutcome(null);
    setRoundResult(null);
    startGame();
  }, [startGame]);

  const handleAnswer = useCallback(
    (label: string) => {
      if (phase !== "play" || !pitchRef.current || answerLocked) return;
      const p = pitchRef.current;
      const ok = labelsMatchAnswer(label, p);
      noteRankedAnswer(label);
      setAnswerLocked(true);
      setPicked(label);
      quizDeadlineRef.current = null;

      if (ok) {
        setFlash("correct");
        recordCorrect(missTrackerRef.current, pitchKey(p));
        const nextStreak = streakRef.current + 1;
        streakRef.current = nextStreak;
        setStreak(nextStreak);
        setBestStreak((b) => Math.max(b, nextStreak));
        bestStreakRoundRef.current = Math.max(
          bestStreakRoundRef.current,
          nextStreak,
        );
        if (mode === "quiz") {
          quizCorrectRef.current += 1;
          setQuizCorrect(quizCorrectRef.current);
        }
        if (mode === "learn") {
          setLearnLine(
            `Richtig: ${answerLabelForPitch(p)} — ${describeWrittenNote(p, clef)}`,
          );
        } else {
          setLearnLine(null);
        }
        advanceAfterAnswer(true);
      } else {
        setFlash("wrong");
        streakRef.current = 0;
        setStreak(0);
        recordMiss(missTrackerRef.current, pitchKey(p));
        if (mode === "quiz") {
          recordQuizMiss(p, clef);
          loseHeart.current();
        }
        setLearnLine(
          `Falsch — richtig: ${answerLabelForPitch(p)}. ${describeWrittenNote(p, clef)}`,
        );
        advanceAfterAnswer(false);
      }
    },
    [
      loseHeart,
      phase,
      answerLocked,
      clef,
      mode,
      recordQuizMiss,
      advanceAfterAnswer,
      noteRankedAnswer,
    ],
  );

  /** Lernen: expliziter „Weiter“-Schritt (Button, Enter oder Leertaste). */
  const handleLearnNext = useCallback(() => {
    if (!awaitingNextRef.current) return;
    awaitingNextRef.current = false;
    setAwaitingNext(false);
    spawnNote();
  }, [spawnNote]);

  useEffect(() => {
    if (phase !== "play" || setupOpen || answerLocked) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (!desktopAnswerShortcutsActive()) return;
      if (!keyboardTargetAllowsShortcuts(e.target)) return;

      const idx = keyboardEventToOptionIndex(e, options.length);
      if (idx === null) return;

      const label = options[idx];
      if (label === undefined) return;

      e.preventDefault();
      handleAnswer(label);
    };

    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [phase, setupOpen, answerLocked, options, handleAnswer]);

  /* Lernen: Enter/Leertaste für „Weiter“ — Antwort-Eingabe ist zu diesem
   * Zeitpunkt gesperrt, es gibt also keine Tastenkollision. */
  useEffect(() => {
    if (phase !== "play" || mode !== "learn" || !awaitingNext || setupOpen)
      return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (!keyboardTargetAllowsShortcuts(e.target)) return;
      /* Fokussierte Buttons/Links behalten ihre native Enter-/Leertaste
       * (der „Weiter“-Button selbst löst über seinen Click aus). */
      if (e.target instanceof HTMLElement) {
        const tag = e.target.tagName;
        if (tag === "BUTTON" || tag === "A") return;
      }
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      handleLearnNext();
    };

    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [phase, mode, awaitingNext, setupOpen, handleLearnNext]);

  const openSetup = useCallback(() => {
    clearTimers();
    rankedRef.current = null;
    lessonRef.current = null;
    setLesson(null);
    setPhase("setup");
    setPitch(null);
    pitchRef.current = null;
  }, [clearTimers]);

  /** Preset-Kachel gewählt → eigenes Set (auch ein noch ladendes) verwerfen. */
  const handleDifficulty = useCallback((d: DifficultyId) => {
    setDifficulty(d);
    setCustomSet(null);
    setPendingSet(null);
    setCustomNotice(null);
  }, []);

  /** „Entfernen“: zurück zur zuletzt gewählten Preset-Stufe. */
  const handleRemoveCustomSet = useCallback(() => {
    setCustomSet(null);
    setPendingSet(null);
    setCustomNotice(null);
  }, []);

  const handleUseCustomSet = useCallback((set: NoteSetSummary) => {
    /* toNoteSetSummary lässt leere Sets nie durch — < 2 trotzdem abfangen. */
    if (set.pitches.length < 2) {
      setCustomNotice("Dieses Set hat zu wenige Noten (mindestens 2).");
      return;
    }
    setCustomSet(set);
    setPendingSet(null);
    setCustomNotice(null);
  }, []);

  // Klang aus dem Urteil abgeleitet: So bleibt die Spiellogik unberührt.
  useEffect(() => {
    if (flash === "correct") soundCorrect(streakRef.current);
    else if (flash === "wrong") soundWrong();
  }, [flash, soundCorrect, soundWrong]);

  const insLabel = INSTRUMENTS.find((i) => i.id === instrument)?.shortLabel;
  const setupBarLabel = customSet
    ? customSet.name
    : hidesInstrumentForDifficulty(difficulty)
      ? DIFFICULTY_LABELS[difficulty].title
      : insLabel;

  if (!hydrated) {
    return (
      <div className="text-dark dark:text-night-muted py-16 text-center text-sm">
        Lädt …
      </div>
    );
  }

  const modeLabel =
    mode === "learn" ? "Lernen" : mode === "quiz" ? "Quiz" : "Endlos";

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-[clamp(0.625rem,1.8dvh,1.5rem)]">
      {phase === "setup" && !libraryOpen && (
        <PathScreen
          tutorials={() => ["noten-lesen-start"]}
          path={NOTEN_PATH}
          state={pathState}
          head={
            <>
              <GameHead
                title="Noten lesen"
                text="Schau dir die Note an und finde schnell ihren Namen."
              />
              <PathChoice
                label="Instrument"
                options={INSTRUMENTS.map(({ id, label }) => ({ id, label }))}
                value={instrument}
                onChange={setInstrument}
              />
            </>
          }
          onStart={() => startLesson(pathState.selectedId)}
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
                    NOTEN_PATH,
                    DAILY_AFTER_SECTION,
                    pathState.progress,
                  )
                    ? null
                    : "Schaff erst Abschnitt 2",
                  onClick: () => startLesson(DAILY_ID),
                },
                {
                  key: "endless",
                  label: "Endlos",
                  icon: InfinityIcon,
                  status: "Drei Herzen",
                  locked: endlessLocked,
                  onClick: () => void startRanked(),
                },
                {
                  key: "board",
                  label: "Bestenliste",
                  icon: Medal,
                  status: "Ansehen",
                  onClick: () => setPhase("board"),
                },
                {
                  key: "free",
                  label: "Frei üben",
                  icon: SlidersHorizontal,
                  status: "Eigene Notensets, Quiz und Endlos",
                  onClick: () => setFreeOpen(true),
                },
              ]}
            />
          }
          below={
            <>
              <FreePractice
                open={freeOpen}
                onToggle={setFreeOpen}
                onStart={startFree}
              >
                <InstrumentSelector
                  instrument={instrument}
                  mode={freeMode}
                  difficulty={difficulty}
                  customSet={
                    customSet
                      ? {
                          name: customSet.name,
                          noteCount: customSet.pitches.length,
                        }
                      : null
                  }
                  customPending={pendingSet ? { name: pendingSet.name } : null}
                  customNotice={customNotice}
                  onInstrument={setInstrument}
                  onMode={setMode}
                  onDifficulty={handleDifficulty}
                  onOpenLibrary={() => setLibraryOpen(true)}
                  onRemoveCustomSet={handleRemoveCustomSet}
                />
              </FreePractice>
            </>
          }
        />
      )}

      {phase === "board" && (
        <LeaderboardView
          game="noten-lesen"
          variants={INSTRUMENTS.map(({ id, label }) => ({ id, label }))}
          variant={instrument}
          onVariant={(id) => setInstrument(id as typeof instrument)}
          playLocked={endlessLocked}
          onPlay={() => void startRanked()}
          onBack={() => setPhase("setup")}
        />
      )}

      {phase === "play" && pitch && (
        <div className="flex flex-col gap-[clamp(0.5rem,1.6dvh,1.25rem)]">
          {lesson && (
            <GameBarSlot>
              <LeaveRunButton onLeave={openSetup} />
            </GameBarSlot>
          )}
          {!lesson && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSetupOpen((o) => !o)}
                aria-expanded={setupOpen}
                aria-label={`Einstellungen: ${setupBarLabel} · ${modeLabel}`}
                className={cn(
                  "border-rule text-ink hover:bg-rule/25 dark:border-night-rule dark:text-night-text dark:hover:bg-night-raised inline-flex min-h-11 items-center gap-2 border px-3 py-2 text-sm font-bold transition-colors active:scale-[0.98] motion-reduce:transition-none motion-reduce:active:scale-100",
                  GAME_FOCUS_RING,
                )}
              >
                <Settings2
                  className="h-4 w-4 shrink-0 stroke-[2]"
                  aria-hidden
                />
                <span aria-hidden>
                  {setupBarLabel}
                  {" · "}
                  {modeLabel}
                </span>
                <ChevronDown
                  className={cn(
                    "h-4 w-4 shrink-0 transition-transform motion-reduce:transition-none",
                    setupOpen && "rotate-180",
                  )}
                  aria-hidden
                />
              </button>
            </div>
          )}

          {setupOpen && !lesson && (
            <div className="border-rule dark:border-night-rule dark:bg-night-raised bg-rule/25 border p-4">
              <InstrumentSelector
                instrument={instrument}
                mode={mode}
                difficulty={difficulty}
                customSet={
                  customSet
                    ? {
                        name: customSet.name,
                        noteCount: customSet.pitches.length,
                      }
                    : null
                }
                customPending={pendingSet ? { name: pendingSet.name } : null}
                customNotice={customNotice}
                onInstrument={setInstrument}
                onMode={setMode}
                onDifficulty={handleDifficulty}
                onOpenLibrary={() => setLibraryOpen(true)}
                onRemoveCustomSet={handleRemoveCustomSet}
              />
              <Button
                type="button"
                size="lg"
                className="spiel-action mt-4 w-full"
                onClick={() => {
                  setSetupOpen(false);
                  lastMidiRef.current = null;
                  /* Geänderte Einstellungen = neue Aufgabe → Serie neu. */
                  setStreak(0);
                  streakRef.current = 0;
                  clearTimers();
                  spawnNote();
                }}
              >
                Übernehmen &amp; weiter
              </Button>
            </div>
          )}

          {!lesson && (
            <GameBarSlot>
              <ScoreBar
                mode={mode}
                streak={streak}
                bestStreak={bestStreak}
                quizCorrect={mode === "quiz" ? quizCorrect : undefined}
                quizIndex={mode === "quiz" ? quizIndex : undefined}
                quizTotal={mode === "quiz" ? QUIZ_ROUND_LEN : undefined}
                secondsLeft={mode === "quiz" ? quizSecondsLeft : null}
              />
            </GameBarSlot>
          )}

          <GameStatus
            mood={
              flash === "correct"
                ? "happy"
                : flash === "wrong"
                  ? "oops"
                  : "listen"
            }
            message={
              flash === "correct"
                ? praiseFor(streak)
                : flash === "wrong"
                  ? "Daneben"
                  : "Wie heißt diese Note?"
            }
            question="Wie heißt diese Note?"
            hearts={mode === "quiz" ? hearts : undefined}
            streak={streak}
            progress={
              mode === "quiz" && !lesson?.ranked
                ? quizIndex / (lesson?.total ?? QUIZ_ROUND_LEN)
                : null
            }
          />
          {lesson?.ranked && <UnrankedNotice reason={unranked} />}
          {flash !== "none" && (
            <LessonFeedback
              overlay={mode !== "learn"}
              tone={flash === "correct" ? "right" : "wrong"}
              title={
                flash === "correct" ? `${praiseFor(streak)}!` : "Leider falsch"
              }
              text={
                flash === "correct"
                  ? null
                  : learnLine?.replace(
                      /^Falsch\s*[—–-]\s*richtig:/,
                      "Richtig ist",
                    )
              }
            />
          )}

          <div className="relative">
            <StaffDisplay
              clef={clef}
              pitch={pitch}
              staffAccidentalLayout={staffAccidentalLayout}
              flash={flash}
              /* Höhe nach Fensterhöhe — die Notenschrift wächst mit. */
              className="h-[clamp(9rem,30dvh,24rem)]"
              /* Positionsbeschreibung statt Tonname, sonst verrät das Label die Antwort. */
              ariaLabel={`Notensystem — ${describeWrittenNote(pitch, clef)}`}
            />
            {/* Nicht nur Farbe: Icon + Text zum Flash (Farbenblindheit). */}
            {flash !== "none" && (
              <div
                aria-hidden
                className={cn(
                  "pointer-events-none absolute top-2 right-2 flex items-center gap-1 px-2 py-1 text-xs font-bold",
                  flash === "correct"
                    ? "on-orange bg-primary text-ink"
                    : "text-paper bg-red-700",
                )}
              >
                {flash === "correct" ? (
                  <Check className="h-3.5 w-3.5 stroke-[3]" />
                ) : (
                  <X className="h-3.5 w-3.5 stroke-[3]" />
                )}
                {flash === "correct" ? "Richtig!" : "Falsch"}
              </div>
            )}
          </div>

          {/* Fester Slot (auch als aria-live-Region dauerhaft gemountet),
           * damit die Antwort-Buttons beim Feedback nicht springen. */}
          <p
            aria-live="polite"
            className={cn(
              "spiel-inline-feedback min-h-[2.75rem] border px-3 py-2 text-sm leading-snug",
              learnLine
                ? "text-ink dark:text-night-text border-rule dark:border-night-rule dark:bg-night-raised bg-rule/25"
                : "border-transparent",
            )}
          >
            {learnLine}
          </p>

          <AnswerButtons
            labels={options}
            layout={answerLayout}
            disabled={answerLocked}
            onPick={handleAnswer}
            pickedLabel={answerLocked ? picked : null}
            correctLabel={answerLocked ? answerLabelForPitch(pitch) : null}
          />
        </div>
      )}

      {phase === "result" && lesson?.ranked && rankedOutcome && (
        <RankedResult
          game="noten-lesen"
          variant={instrument}
          outcome={rankedOutcome}
          onAgain={() => void startRanked()}
          onContinue={openSetup}
        />
      )}

      {phase === "result" &&
        roundResult &&
        lesson &&
        !lesson.ranked &&
        outcome && (
          <PathResult
            percent={outcome.percent}
            value={`${roundResult.correct}/${roundResult.total}`}
            valueLabel="richtig"
            rows={[["Beste Serie", String(roundResult.bestStreakRound)]]}
            challenge={
              lesson.challengeSection === null
                ? null
                : {
                    passed: outcome.passed,
                    nextSection: NOTEN_PATH.sections[
                      lesson.challengeSection + 1
                    ]
                      ? lesson.challengeSection + 2
                      : null,
                  }
            }
            detailsLabel="Diese Noten nochmal anschauen"
            onAgain={() => startLesson(lesson.id)}
            onContinue={openSetup}
          >
            {roundResult.missed && roundResult.missed.length > 0 ? (
              <ul className="space-y-1.5">
                {roundResult.missed.map((m) => (
                  <li
                    key={`${m.label}|${m.description}`}
                    className="text-dark dark:text-night-muted text-sm leading-snug"
                  >
                    <span className="text-ink dark:text-night-text font-bold">
                      {m.label}
                    </span>{" "}
                    — {m.description}
                  </li>
                ))}
              </ul>
            ) : null}
          </PathResult>
        )}

      {phase === "result" && roundResult && !lesson && (
        <NoteReadingResultView
          result={roundResult}
          bestScore={aggregates?.bestScore ?? 0}
          plays={aggregates?.plays ?? 0}
        />
      )}

      {/* „Weiter“ steht auch vor der Antwort (gesperrt), damit der Inhalt beim
       * Erscheinen nicht springt. */}
      {phase === "play" && pitch && mode === "learn" && !libraryOpen && (
        <GameDock>
          <Button
            type="button"
            size="lg"
            className="spiel-action w-full"
            onClick={handleLearnNext}
            disabled={!awaitingNext}
          >
            Weiter
          </Button>
        </GameDock>
      )}

      {phase === "result" && roundResult && !lesson && !libraryOpen && (
        <GameDock>
          <div className="flex flex-col gap-2">
            <Button
              type="button"
              size="lg"
              className="spiel-action w-full"
              onClick={() => {
                setRoundResult(null);
                startFree();
              }}
            >
              Nochmal spielen
            </Button>
            <Button type="button" variant="outline" onClick={openSetup}>
              Schwierigkeit und Modus
            </Button>
          </div>
        </GameDock>
      )}

      {/* Kein clef/lockClef: Jedes Set ist spielbar, weil sein Schlüssel das
       * Notensystem bestimmt. Die Bibliothek ruft recordUse selbst auf. */}
      <NoteSetLibrary
        open={libraryOpen}
        onClose={() => setLibraryOpen(false)}
        onUse={handleUseCustomSet}
      />
    </div>
  );
}
