export type GermanLetter = "C" | "D" | "E" | "F" | "G" | "A" | "H";

/** Written pitch as on the part (German H, never English B for naturals). */
export type WrittenPitch = {
  letter: GermanLetter;
  octave: number;
  alter: -1 | 0 | 1;
};

export type ClefKind = "treble" | "bass" | "alto" | "tenor";

export type InstrumentId = "trumpet_c" | "horn_f" | "trombone" | "tuba";

export type DifficultyId =
  | "beginner"
  | "intermediate"
  | "alto_beginner"
  | "alto_intermediate"
  | "tenor_beginner"
  | "tenor_intermediate"
  | "advanced"
  | "expert"
  | "hardcore";

/** Chromatic pool, 12-option grid, random key / explicit accidentals. */
export function isChromaticDifficulty(d: DifficultyId): boolean {
  return d === "advanced" || d === "expert" || d === "hardcore";
}

/** Hauptauswahl im Setup (Violin-/Bass-instrumentbezogen). */
export const DIFFICULTY_ORDER_PRIMARY: DifficultyId[] = [
  "beginner",
  "intermediate",
  "advanced",
  "expert",
];

/** Einklappbare Gruppe: C-Schlüssel üben + Hardcore. */
export const DIFFICULTY_ORDER_EXTRA: DifficultyId[] = [
  "alto_beginner",
  "alto_intermediate",
  "tenor_beginner",
  "tenor_intermediate",
  "hardcore",
];

/** Alle Stufen (z. B. für Migration / Vollständigkeit). */
export const DIFFICULTY_ORDER: DifficultyId[] = [
  ...DIFFICULTY_ORDER_PRIMARY,
  ...DIFFICULTY_ORDER_EXTRA,
];

export function isExtraSectionDifficulty(id: DifficultyId): boolean {
  return DIFFICULTY_ORDER_EXTRA.includes(id);
}

/** Altschlüssel / Tenorschlüssel nur üben (fester Schlüssel, kein Instrument). */
export function fixedLearningClef(d: DifficultyId): "alto" | "tenor" | null {
  if (d === "alto_beginner" || d === "alto_intermediate") return "alto";
  if (d === "tenor_beginner" || d === "tenor_intermediate") return "tenor";
  return null;
}

export function hidesInstrumentForDifficulty(d: DifficultyId): boolean {
  return fixedLearningClef(d) != null || d === "expert" || d === "hardcore";
}

export type GameModeId = "learn" | "quiz" | "endless";

export type InstrumentConfig = {
  id: InstrumentId;
  label: string;
  shortLabel: string;
  clef: ClefKind;
  /** Written range on the staff; answers are German written pitch names. */
  description: string;
};

export const INSTRUMENTS: InstrumentConfig[] = [
  {
    id: "trumpet_c",
    label: "Trompete",
    shortLabel: "Tr.",
    clef: "treble",
    description: "Violinschlüssel, für Trompete in B oder C.",
  },
  {
    id: "horn_f",
    label: "Horn in F",
    shortLabel: "Hr. F",
    clef: "treble",
    description: "Violinschlüssel, klingt eine Quinte tiefer als notiert.",
  },
  {
    id: "trombone",
    label: "Posaune",
    shortLabel: "Pos.",
    clef: "bass",
    description: "Bassschlüssel, klingt wie notiert.",
  },
  {
    id: "tuba",
    label: "Tuba",
    shortLabel: "Tu.",
    clef: "bass",
    description: "Bassschlüssel, klingt wie notiert.",
  },
];

export const DIFFICULTY_LABELS: Record<
  DifficultyId,
  { title: string; hint: string }
> = {
  beginner: {
    title: "Anfänger",
    hint: "Die ersten Töne, ohne Vorzeichen",
  },
  intermediate: {
    title: "Mittel",
    hint: "Mehr Töne, ohne Vorzeichen",
  },
  alto_beginner: {
    title: "Altschlüssel (Anfänger)",
    hint: "Die ersten Töne, ohne Vorzeichen",
  },
  alto_intermediate: {
    title: "Altschlüssel (Mittel)",
    hint: "Mehr Töne, ohne Vorzeichen",
  },
  tenor_beginner: {
    title: "Tenorschlüssel (Anfänger)",
    hint: "Die ersten Töne, ohne Vorzeichen",
  },
  tenor_intermediate: {
    title: "Tenorschlüssel (Mittel)",
    hint: "Mehr Töne, ohne Vorzeichen",
  },
  advanced: {
    title: "Fortgeschritten",
    hint: "Viele Töne mit Vorzeichen (Cis, Des, Es …)",
  },
  expert: {
    title: "Experte",
    hint: "Violin- und Bassschlüssel im Wechsel, alle Töne mit Vorzeichen",
  },
  hardcore: {
    title: "Hardcore",
    hint: "Alle vier Schlüssel im Wechsel, alle Töne mit Vorzeichen",
  },
};

export const GAME_MODE_LABELS: Record<
  GameModeId,
  { title: string; hint: string }
> = {
  learn: {
    title: "Lernen",
    hint: "Ohne Zeitlimit, mit Erklärung zu jeder Note",
  },
  quiz: {
    title: "Quiz",
    hint: "Eine Runde auf Zeit mit Auswertung am Ende",
  },
  endless: {
    title: "Endlos",
    hint: "Wie viele schaffst du hintereinander?",
  },
};

/** Alter Key (nur noch Migrationsquelle) — Instrument als roher String. */
export const STORAGE_INSTRUMENT_KEY = "pwr-noten-lesen-instrument";

/** Neuer Key: ein JSON-Blob mit Instrument, Schwierigkeit und Modus. */
export const STORAGE_SETTINGS_KEY = "pwr-noten-lesen-settings";
