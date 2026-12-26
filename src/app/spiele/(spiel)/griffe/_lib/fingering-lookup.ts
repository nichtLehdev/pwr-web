import {
  answerLabelForPitch,
  writtenPitchToMidi,
} from "../../noten-lesen/_lib/pitch";
import type { WrittenPitch } from "../../noten-lesen/_lib/types";
import type { GriffeDifficultyId, GriffeInstrumentId } from "./types";

export type FingeringEntry = {
  /** Jede innere Liste ist eine gültige Kombination (Ventile „1+2“ als ein String). */
  variants: string[][];
  merkhilfe?: string;
};

function entry(v: string[][], m?: string): FingeringEntry {
  return { variants: v, merkhilfe: m };
}

/**
 * Griffe nach geschriebenem B‑Trompeten‑MIDI, Ges3 (54) bis E6 (88). Die C‑Stimme zeigt
 * den Konzertton → Lookup `+2`. Zeilenkommentare: MIDI — Stimmton — Konzert (große Sekunde tiefer).
 */
const TRUMPET_BY_MIDI: Partial<Record<number, FingeringEntry>> = {
  // 54 — Stimm Ges3 — Konzert: E3
  54: entry([["1", "2", "3"]]),
  // 55 — Stimm G3 — Konzert: F3
  55: entry([["1", "3"]]),
  // 56 — Stimm As3 — Konzert: Ges3
  56: entry([["2", "3"]]),
  // 57 — Stimm A3 — Konzert: G3
  57: entry([["1", "2"], ["3"]]),
  // 58 — Stimm B3 — Konzert: As3
  58: entry([["1"]]),
  // 59 — Stimm H3 — Konzert: A3
  59: entry([["2"]]),
  // 60 — Stimm C4 — Konzert: B3
  60: entry([["0"]]),
  // 61 — Stimm Des4 — Konzert: H3
  61: entry([["1", "2", "3"]]),
  // 62 — Stimm D4 — Konzert: C4
  62: entry([["1", "3"]]),
  // 63 — Stimm Es4 — Konzert: Des4
  63: entry([["2", "3"]]),
  // 64 — Stimm E4 — Konzert: D4
  64: entry([["1", "2"], ["3"]]),
  // 65 — Stimm F4 — Konzert: Es4
  65: entry([["1"]]),
  // 66 — Stimm Fis4 — Konzert: E4
  66: entry([["2"]]),
  // 67 — Stimm G4 — Konzert: F4
  67: entry([["0"], ["1", "3"]]),
  // 68 — Stimm As4 — Konzert: Ges4
  68: entry([["2", "3"]]),
  // 69 — Stimm A4 — Konzert: G4
  69: entry([["1", "2"], ["3"]]),
  // 70 — Stimm B4 — Konzert: As4
  70: entry([["1"]]),
  // 71 — Stimm H4 — Konzert: A4
  71: entry([["2"]]),
  // 72 — Stimm C5 — Konzert: B4
  72: entry([["0"]]),
  // 73 — Stimm Des5 — Konzert: H4
  73: entry([["1", "2"], ["3"]]),
  // 74 — Stimm D5 — Konzert: C5
  74: entry([["1"], ["1", "3"]]),
  // 75 — Stimm Es5 — Konzert: Des5
  75: entry([["2", "3"]]),
  // 76 — Stimm E5 — Konzert: D5
  76: entry([["0"], ["1", "2"], ["3"]]),
  // 77 — Stimm F5 — Konzert: Es5
  77: entry([["1"]]),
  // 78 — Stimm Ges5 — Konzert: E5
  78: entry([["2"]]),
  // 79 — Stimm G5 — Konzert: F5
  79: entry([["0"], ["1", "3"]]),
  // 80 — Stimm As5 — Konzert: Ges5
  80: entry([["2", "3"]]),
  // 81 — Stimm A5 — Konzert: G5
  81: entry([["1", "2"], ["3"]]),
  // 82 — Stimm B5 — Konzert: As5
  82: entry([["1"]]),
  // 83 — Stimm H5 — Konzert: A5
  83: entry([["2"]]),
  // 84 — Stimm C6 — Konzert: B5
  84: entry([["0"]]),
  // 85 — Stimm Des6 — Konzert: H5
  85: entry([
    ["1", "2"],
    ["1", "2", "3"],
  ]),
  // 86 — Stimm D6 — Konzert: C6
  86: entry([["1"]]),
  // 87 — Stimm Es6 — Konzert: Des6
  87: entry([["2", "3"]]),
  // 88 — Stimm E6 — Konzert: D6
  88: entry([["0"], ["1", "2"]]),
};

/**
 * Tenorhorn in B, Konzert‑MIDI. Griff = Naturton (46, 53, 58, 62, 65, 70) minus Ventilsumme
 * (Halbtöne: 1 = 2, 2 = 1, 3 = 3, 4 = 5). Die B‑Tuba klingt eine Oktave tiefer → Lookup `+12`.
 */
const LOW_B_BY_MIDI: Partial<Record<number, FingeringEntry>> = {
  // 40 — E2
  40: entry([
    ["2", "4"],
    ["1", "2", "3"],
  ]),
  // 41 — F2
  41: entry([["4"], ["1", "3"]]),
  // 42 — Ges2
  42: entry([["2", "3"]]),
  // 43 — G2
  43: entry([["1", "2"], ["3"]]),
  // 44 — As2
  44: entry([["1"]]),
  // 45 — A2
  45: entry([["2"]]),
  // 46 — B2
  46: entry([["0"]]),
  // 47 — H2
  47: entry([
    ["2", "4"],
    ["1", "2", "3"],
  ]),
  // 48 — C3
  48: entry([["4"], ["1", "3"]]),
  // 49 — Des3
  49: entry([["2", "3"]]),
  // 50 — D3
  50: entry([["1", "2"], ["3"]]),
  // 51 — Es3
  51: entry([["1"]]),
  // 52 — E3
  52: entry([["2"]]),
  // 53 — F3
  53: entry([["0"]]),
  // 54 — Ges3
  54: entry([["2", "3"]]),
  // 55 — G3
  55: entry([["1", "2"], ["3"]]),
  // 56 — As3
  56: entry([["1"]]),
  // 57 — A3
  57: entry([["2"]]),
  // 58 — B3
  58: entry([["0"]]),
  // 59 — H3
  59: entry([["1", "2"], ["3"]]),
  // 60 — C4
  60: entry([["1"], ["1", "3"], ["4"]]),
  // 61 — Des4
  61: entry([["2"], ["2", "3"]]),
  // 62 — D4
  62: entry([["0"], ["1", "2"], ["3"]]),
  // 63 — Es4
  63: entry([["1"]]),
  // 64 — E4
  64: entry([["2"]]),
  // 65 — F4
  65: entry([["0"]]),
  // 66 — Ges4
  66: entry([["2", "3"]]),
  // 67 — G4
  67: entry([["1", "2"], ["3"]]),
  // 68 — As4
  68: entry([["1"]]),
  // 69 — A4
  69: entry([["2"]]),
  // 70 — B4
  70: entry([["0"]]),
};

/** F‑Horn (ohne B‑Seite), geschriebenes MIDI. Naturtöne: 55, 60, 64, 67, 72, 74, 76, 79. */
const HORN_F_BY_MIDI: Partial<Record<number, FingeringEntry>> = {
  // 55 — G3
  55: entry([["0"], ["1", "3"]]),
  // 56 — As3
  56: entry([["2", "3"]]),
  // 57 — A3
  57: entry([["1", "2"], ["3"]]),
  // 58 — B3
  58: entry([["1"]]),
  // 59 — H3
  59: entry([["2"]]),
  // 60 — C4
  60: entry([["0"]]),
  // 61 — Des4
  61: entry([["1", "2"], ["3"]]),
  // 62 — D4
  62: entry([["1"], ["1", "3"]]),
  // 63 — Es4
  63: entry([["2"], ["2", "3"]]),
  // 64 — E4
  64: entry([["0"], ["1", "2"], ["3"]]),
  // 65 — F4
  65: entry([["1"]]),
  // 66 — Ges4
  66: entry([["2"]]),
  // 67 — G4
  67: entry([["0"]]),
  // 68 — As4
  68: entry([["2", "3"]]),
  // 69 — A4
  69: entry([["1", "2"], ["3"]]),
  // 70 — B4
  70: entry([["1"]]),
  // 71 — H4
  71: entry([["2"]]),
  // 72 — C5
  72: entry([["0"]]),
  // 73 — Des5
  73: entry([["2"], ["1", "2"], ["3"]]),
  // 74 — D5
  74: entry([["0"], ["1"]]),
  // 75 — Es5
  75: entry([["2"], ["2", "3"]]),
  // 76 — E5
  76: entry([["0"], ["1", "2"], ["3"]]),
  // 77 — F5
  77: entry([["1"]]),
  // 78 — Ges5
  78: entry([["2"]]),
  // 79 — G5
  79: entry([["0"]]),
};

/**
 * Tenorposaune, Konzert‑MIDI G4 (67) bis E2 (40); erste Variante = Standard.
 * `2+`/`2-` = hoher/tiefer 2. Platz, `*1` = 1. Platz mit Quartventil.
 */
const TROMBONE_BY_MIDI: Partial<Record<number, FingeringEntry>> = {
  // 67 — Konzert: G4
  67: entry([["2+"], ["4"]]),
  // 66 — Konzert: Ges4
  66: entry([["3+"], ["5"]]),
  // 65 — Konzert: F4
  65: entry([["1"]]),
  // 64 — Konzert: E4
  64: entry([["2"]]),
  // 63 — Konzert: Es4
  63: entry([["3"]]),
  // 62 — Konzert: D4
  62: entry([["1"], ["4"]]),
  // 61 — Konzert: Des4
  61: entry([["2"]]),
  // 60 — Konzert: C4
  60: entry([["3"]]),
  // 59 — Konzert: H3
  59: entry([["4"]]),
  // 58 — Konzert: B3
  58: entry([["1"]]),
  // 57 — Konzert: A3
  57: entry([["2"]]),
  // 56 — Konzert: As3
  56: entry([["3"]]),
  // 55 — Konzert: G3
  55: entry([["4"]]),
  // 54 — Konzert: Ges3
  54: entry([["5"]]),
  // 53 — Konzert: F3
  53: entry([["1"]]),
  // 52 — Konzert: E3
  52: entry([["2"]]),
  // 51 — Konzert: Es3
  51: entry([["3"]]),
  // 50 — Konzert: D3
  50: entry([["4"]]),
  // 49 — Konzert: Des3
  49: entry([["5"]]),
  // 48 — Konzert: C3
  48: entry([["6"], ["*1"]]),
  // 47 — Konzert: H2
  47: entry([["7"], ["*2"]]),
  // 46 — Konzert: B2
  46: entry([["1"]]),
  // 45 — Konzert: A2
  45: entry([["2"]]),
  // 44 — Konzert: As2
  44: entry([["3"]]),
  // 43 — Konzert: G2
  43: entry([["4"]]),
  // 42 — Konzert: Ges2
  42: entry([["5"]]),
  // 41 — Konzert: F2
  41: entry([["6"]]),
  // 40 — Konzert: E2
  40: entry([["7"]]),
};

/** Drei Ventile haben kein viertes: solche Varianten fallen beim Tenorhorn weg. */
function withoutFourthValve(e: FingeringEntry): FingeringEntry {
  return { ...e, variants: e.variants.filter((v) => !v.includes("4")) };
}

export function getRawFingeringEntry(
  inst: GriffeInstrumentId,
  p: WrittenPitch,
): FingeringEntry | null {
  const m = writtenPitchToMidi(p);
  switch (inst) {
    case "trumpet_c":
      return TRUMPET_BY_MIDI[m + 2] ?? null;
    case "trumpet_bb":
      return TRUMPET_BY_MIDI[m] ?? null;
    case "horn_f":
      return HORN_F_BY_MIDI[m] ?? null;
    case "tenorhorn": {
      const e = LOW_B_BY_MIDI[m];
      return e ? withoutFourthValve(e) : null;
    }
    case "trombone":
      return TROMBONE_BY_MIDI[m] ?? null;
    case "tuba":
      return LOW_B_BY_MIDI[m + 12] ?? null;
  }
}

/** Für Anfänger/Mittel nur erste Variante; Fortgeschritten alle. */
export function fingeringsForDifficulty(
  inst: GriffeInstrumentId,
  p: WrittenPitch,
  difficulty: GriffeDifficultyId,
): FingeringEntry | null {
  const raw = getRawFingeringEntry(inst, p);
  if (!raw) return null;
  // Tuben gibt es mit drei und vier Ventilen: 1+3 und 4 gelten immer beide.
  if (difficulty === "advanced" || inst === "tuba") return raw;
  return {
    variants: [raw.variants[0]!],
    merkhilfe: raw.merkhilfe,
  };
}

export function fingeringSetsEqual(a: string[], b: string[]): boolean {
  const norm = (s: string[]) =>
    [...s]
      .map((x) => x.trim())
      .filter((x) => x && x !== "0")
      .sort()
      .join("+");
  return norm(a) === norm(b);
}

/**
 * Erwartetes „2+“/„2-“ akzeptiert auch „2“, aber nicht umgekehrt;
 * Quartventil-Token (`*1`) müssen exakt stimmen.
 */
export function slideTokenMatches(
  expected: string,
  submitted: string,
): boolean {
  const e = expected.trim();
  const s = submitted.trim();
  if (e === s) return true;
  const m = /^([1-7])[+-]$/.exec(e);
  return m != null && s === m[1];
}

/** Vergleich einer erwarteten Variante mit einer Spieler-Eingabe. */
function variantMatches(
  inst: GriffeInstrumentId,
  expected: string[],
  submitted: string[],
): boolean {
  if (inst === "trombone") {
    const e = expected[0];
    const s = submitted[0];
    if (!e || !s) return false;
    return slideTokenMatches(e, s);
  }
  return fingeringSetsEqual(submitted, expected);
}

/** Spieler-Eingabe „1+2“ oder Posaune eine Ziffer → Stringliste. */
export function parseValveInput(s: string): string[] {
  const t = s.trim().toLowerCase();
  if (t === "0" || t === "offen" || t === "") return [];
  return t
    .split("+")
    .map((x) => x.trim())
    .filter(Boolean);
}

export function formatValveLabel(valves: string[]): string {
  const pressed = [...valves]
    .map((x) => x.trim())
    .filter((x) => x && x !== "0");
  if (pressed.length === 0) return "offen";
  return pressed.sort((a, b) => Number(a) - Number(b)).join("+");
}

export function formatSlideLabel(token: string): string {
  const t = token.trim();
  const quart = t.startsWith("*");
  const raw = quart ? t.slice(1) : t;
  const m = raw.match(/^([1-7])([+-])?$/);
  if (!m) return `${token}. Platz`;
  const pos = m[1]!;
  const sign = m[2];
  if (quart) return `${pos}. Platz (mit Quartventil)`;
  if (sign === "+") return `hoher ${pos}. Platz`;
  if (sign === "-") return `tiefer ${pos}. Platz`;
  return `${pos}. Platz`;
}

export function formatVariantDisplay(
  inst: GriffeInstrumentId,
  combo: string[],
): string {
  if (inst === "trombone") {
    return formatSlideLabel(combo[0] ?? "?");
  }
  return formatValveLabel(combo);
}

export function isAnswerCorrect(
  inst: GriffeInstrumentId,
  pitch: WrittenPitch,
  difficulty: GriffeDifficultyId,
  submitted: string[][],
): boolean {
  const entry = fingeringsForDifficulty(inst, pitch, difficulty);
  if (!entry || submitted.length === 0) return false;
  for (const alt of entry.variants) {
    for (const sub of submitted) {
      if (variantMatches(inst, alt, sub)) return true;
    }
  }
  return false;
}

export function isAnswerCorrectAdvancedAll(
  inst: GriffeInstrumentId,
  pitch: WrittenPitch,
  submitted: string[][],
): boolean {
  const raw = getRawFingeringEntry(inst, pitch);
  if (!raw || submitted.length === 0) return false;
  for (const alt of raw.variants) {
    for (const sub of submitted) {
      if (variantMatches(inst, alt, sub)) return true;
    }
  }
  return false;
}

export function merkhilfeFor(
  inst: GriffeInstrumentId,
  pitch: WrittenPitch,
): string {
  const raw = getRawFingeringEntry(inst, pitch);
  if (raw?.merkhilfe) return raw.merkhilfe;
  const label = answerLabelForPitch(pitch);
  if (inst === "trombone") {
    return `Merke dir die Zugposition für ${label} — gleichbleibender Strich, andere Partialtöne.`;
  }
  if (raw?.variants.some((v) => v.includes("4"))) {
    return `Für ${label}: Ventil 4 klingt wie 1+3, nur sauberer. Ohne viertes Ventil nimmst du 1+3.`;
  }
  return `Für ${label}: langsam die Ventilkombination vergleichen (1 = Zeigefinger oben).`;
}
