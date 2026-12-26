import type {
  GermanLetter,
  InstrumentId,
  WrittenPitch,
} from "../../noten-lesen/_lib/types";
import { midiToWrittenPitch } from "../../noten-lesen/_lib/ranges";
import type { GriffeDifficultyId, GriffeInstrumentId } from "./types";

/** Instrument mit demselben Schlüssel im Noten-Lese-Spiel. */
export function griffeToNotenInstrumentId(
  id: GriffeInstrumentId,
): InstrumentId {
  if (id === "trumpet_bb") return "trumpet_c";
  if (id === "tenorhorn") return "trombone";
  return id;
}

function p(
  letter: GermanLetter,
  octave: number,
  alter: -1 | 0 | 1 = 0,
): WrittenPitch {
  return { letter, octave, alter };
}

/**
 * B-Dur-orientiert wie Bläserschulen — bewusst unabhängig vom Noten-Lese-Spiel,
 * dessen Umfänge etwa einen Posaunen-Anfänger um den 2. Zug statt um B2 ergäben.
 */

/** Posaune und Tenorhorn (Konzert, Bassschlüssel): Anfänger = B2–F3 in B-Dur. */
const TROMBONE_BEGINNER: WrittenPitch[] = [
  p("H", 2, -1), // B2 — 1. Zug
  p("C", 3), // C3 — 6. Zug
  p("D", 3), // D3 — 4. Zug
  p("E", 3, -1), // Es3 — 3. Zug
  p("F", 3), // F3 — 1. Zug
];

/** Mittel: dazu As3/G3/A3/B3 — obere B-Dur-Umgebung. */
const TROMBONE_INTERMEDIATE: WrittenPitch[] = [
  ...TROMBONE_BEGINNER,
  p("G", 3), // G3 — 4. Zug
  p("A", 3, -1), // As3 — 3. Zug
  p("A", 3), // A3 — 2. Zug
  p("H", 3, -1), // B3 — 1. Zug
];

/** Trompete und Horn, geschriebene B-Lage (C-Stimme: `pick-pitch` wandelt −2 nach Konzert). Anfänger: C4–G4. */
const TRUMPET_BEGINNER: WrittenPitch[] = [
  p("C", 4), // C4 — offen
  p("D", 4), // D4 — 1+3
  p("E", 4), // E4 — 1+2
  p("F", 4), // F4 — 1
  p("G", 4), // G4 — offen
];

/** Mittel: dazu Fis4/B4-Region sowie A4, H4, C5. */
const TRUMPET_INTERMEDIATE: WrittenPitch[] = [
  ...TRUMPET_BEGINNER,
  p("F", 4, 1), // Fis4 — 2
  p("A", 4), // A4 — 1+2
  p("H", 4, -1), // B4 — 1
  p("H", 4), // H4 — 2
  p("C", 5), // C5 — offen
];

/** Fortgeschritten: chromatischer Bereich der Grifftabelle in Anzeige-MIDI (C-Stimme = Stimmton − 2). */
export function griffeAdvancedDisplayMidiRange(
  instrument: GriffeInstrumentId,
): {
  lo: number;
  hi: number;
} {
  if (instrument === "trombone") return { lo: 40, hi: 67 }; // E2–G4 (Konzert)
  if (instrument === "tuba") return { lo: 29, hi: 58 }; // F1–B3 (Konzert)
  if (instrument === "tenorhorn") return { lo: 40, hi: 67 }; // E2–G4 (Konzert)
  if (instrument === "horn_f") return { lo: 55, hi: 79 }; // geschriebenes G3–G5
  if (instrument === "trumpet_c") return { lo: 52, hi: 86 }; // Konzert E3–D6
  return { lo: 54, hi: 88 }; // geschriebenes Ges3–E6
}

/** Kreuz-Schreibweise zu den schwarzen Tasten (Cis, Dis, Fis, Gis, Ais). */
function sharpEnharmonic(midi: number): WrittenPitch | null {
  const pc = ((midi % 12) + 12) % 12;
  const octave = Math.floor(midi / 12) - 1;
  switch (pc) {
    case 1:
      return { letter: "C", octave, alter: 1 };
    case 3:
      return { letter: "D", octave, alter: 1 };
    case 6:
      return { letter: "F", octave, alter: 1 };
    case 8:
      return { letter: "G", octave, alter: 1 };
    case 10:
      return { letter: "A", octave, alter: 1 };
    default:
      return null;
  }
}

/**
 * Flach-Schreibweise, bei schwarzen Tasten zusätzlich Kreuz. `pick-pitch` wählt erst
 * nach dem MIDI-Wurf, damit schwarze Tasten nicht doppelt gewichtet werden.
 */
export function spellingsForMidi(midi: number): WrittenPitch[] {
  const flat = midiToWrittenPitch(midi);
  const sharp = sharpEnharmonic(midi);
  return sharp ? [flat, sharp] : [flat];
}

/**
 * Feste Pools für Anfänger/Mittel; Fortgeschritten würfelt `pick-pitch` chromatisch.
 * Tuba: dieselben Töne wie das Tenorhorn, eine Oktave tiefer.
 */
export function griffePitchPool(
  instrument: GriffeInstrumentId,
  difficulty: GriffeDifficultyId,
): WrittenPitch[] {
  if (instrument === "tuba") {
    return griffePitchPool("tenorhorn", difficulty).map((pitch) => ({
      ...pitch,
      octave: pitch.octave - 1,
    }));
  }
  if (instrument === "trombone" || instrument === "tenorhorn") {
    return difficulty === "intermediate"
      ? TROMBONE_INTERMEDIATE
      : TROMBONE_BEGINNER;
  }
  return difficulty === "intermediate"
    ? TRUMPET_INTERMEDIATE
    : TRUMPET_BEGINNER;
}
