import type { GameModeId } from "../../noten-lesen/_lib/types";

export type { GameModeId };

export type GriffeInstrumentId =
  "trumpet_c" | "trumpet_bb" | "horn_f" | "tenorhorn" | "trombone" | "tuba";

export type GriffeDifficultyId = "beginner" | "intermediate" | "advanced";

/**
 * Feste Stufen oder „Eigenes Set“. Die Grifftabellen kennen nur die festen Stufen —
 * Custom bewertet wie Fortgeschritten (alle Varianten).
 */
export type GriffeDifficultyChoice = GriffeDifficultyId | "custom";

/** Persistierte Referenz auf das aktive Notenset (Details per publicId laden). */
export type StoredCustomSetRef = { publicId: string; name: string };

export type GriffeInstrumentConfig = {
  id: GriffeInstrumentId;
  label: string;
  shortLabel: string;
  /** Trompete/Tuba: valves; Posaune: slide */
  inputKind: "valves3" | "valves4" | "slide";
  description: string;
};

export const GRIFFE_INSTRUMENTS: GriffeInstrumentConfig[] = [
  {
    id: "trumpet_c",
    label: "Trompete in B (C-Stimme)",
    shortLabel: "Tr. C-St.",
    inputKind: "valves3",
    description:
      "Klingend notiert, wie im Posaunenchor üblich. Du greifst auf der B‑Trompete einen Ganzton höher.",
  },
  {
    id: "trumpet_bb",
    label: "Trompete in B",
    shortLabel: "Tr. B",
    inputKind: "valves3",
    description:
      "Für B‑Stimmen: klingt einen Ganzton tiefer als notiert, ein geschriebenes F also als Es.",
  },
  {
    id: "horn_f",
    label: "Horn in F",
    shortLabel: "Hr. F",
    inputKind: "valves3",
    description:
      "Griffe fürs F‑Horn. Es klingt eine Quinte tiefer als notiert. Für das B‑Horn gelten andere Griffe.",
  },
  {
    id: "tenorhorn",
    label: "Tenorhorn, Bariton, Euphonium",
    shortLabel: "Tenorh.",
    inputKind: "valves3",
    description:
      "Instrument in B mit drei Ventilen, klingend im Bassschlüssel notiert.",
  },
  {
    id: "trombone",
    label: "Posaune",
    shortLabel: "Pos.",
    inputKind: "slide",
    description: "Zugpositionen 1–7.",
  },
  {
    id: "tuba",
    label: "Tuba in B",
    shortLabel: "Tuba B",
    inputKind: "valves4",
    description:
      "B‑Tuba, klingend im Bassschlüssel notiert. Mit drei Ventilen greifst du 1+3 statt 4. Für F‑ und Es‑Tuba gelten andere Griffe.",
  },
];

export const GRIFFE_DIFFICULTY_LABELS: Record<
  GriffeDifficultyId,
  { title: string; hint: string }
> = {
  beginner: {
    title: "Anfänger",
    hint: "Die ersten Töne rund um B-Dur, nur Standardgriffe",
  },
  intermediate: {
    title: "Mittel",
    hint: "Mehr Töne rund um B-Dur, nur Standardgriffe",
  },
  advanced: {
    title: "Fortgeschritten",
    hint: "Alle Töne mit Vorzeichen, auch Alternativgriffe zählen",
  },
};

export const GRIFFE_MODE_LABELS: Record<
  GameModeId,
  { title: string; hint: string }
> = {
  learn: {
    title: "Lernen",
    hint: "Ohne Zeitlimit, mit Erklärung zu jedem Griff",
  },
  quiz: {
    title: "Quiz",
    hint: "Eine Runde mit Auswertung am Ende",
  },
  endless: {
    title: "Endlos",
    hint: "Wie viele schaffst du hintereinander?",
  },
};

/** Nur noch für die Migration: alter Einzel-Key mit dem Instrument. */
export const STORAGE_GRIFFE_INSTRUMENT_KEY = "pwr-griffe-instrument";

/** Instrument + Schwierigkeit + Modus als ein JSON-Blob. */
export const STORAGE_GRIFFE_SETTINGS_KEY = "pwr-griffe-settings";
