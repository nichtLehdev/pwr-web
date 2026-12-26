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
    label: "Trompete in B — C-Stimme",
    shortLabel: "Tr. C-St.",
    inputKind: "valves3",
    description:
      "Konzertnotation (Posaunenchor-C-Stimme): was du siehst, ist der klingende Ton — gegriffen auf der B‑Trompete (Stimmton = Konzert + 2 Halbtöne).",
  },
  {
    id: "trumpet_bb",
    label: "Trompete in B",
    shortLabel: "Tr. B",
    inputKind: "valves3",
    description:
      "Normale B‑Stimm‑Notation: geschriebener Ton wie auf der Stimme — klingend eine große Sekunde tiefer (z. B. geschriebenes F = Es).",
  },
  {
    id: "horn_f",
    label: "Horn in F",
    shortLabel: "Hr. F",
    inputKind: "valves3",
    description:
      "Griffe des F‑Horns, geschrieben in F: klingt eine Quinte tiefer. Für das B‑Horn gelten andere Griffe.",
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
    description:
      "Zugpositionen 1–7 (geschriebener Tenor-/Bassschlüssel wie üblich).",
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
    hint: "Erste Töne rund um B-Dur, nur Standard-Griffe",
  },
  intermediate: {
    title: "Mittel",
    hint: "Erweiterter Tonumfang (B-Dur-orientiert), Standard-Griffe",
  },
  advanced: {
    title: "Fortgeschritten",
    hint: "Voller Umfang mit Vorzeichen; Alternativ-Griffe möglich",
  },
};

export const GRIFFE_MODE_LABELS: Record<
  GameModeId,
  { title: string; hint: string }
> = {
  learn: {
    title: "Lernen",
    hint: "Griff und Erklärung bleiben stehen — weiter im eigenen Tempo, kein Timer",
  },
  quiz: {
    title: "Quiz",
    hint: "Runde mit Auswertung",
  },
  endless: {
    title: "Endlos",
    hint: "Nur Serie zählt",
  },
};

/** Nur noch für die Migration: alter Einzel-Key mit dem Instrument. */
export const STORAGE_GRIFFE_INSTRUMENT_KEY = "pwr-griffe-instrument";

/** Instrument + Schwierigkeit + Modus als ein JSON-Blob. */
export const STORAGE_GRIFFE_SETTINGS_KEY = "pwr-griffe-settings";
