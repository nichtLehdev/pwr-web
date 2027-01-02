import { describe, expect, it } from "@jest/globals";
import type { WrittenPitch } from "../../../noten-lesen/_lib/types";
import { midiToWrittenPitch } from "../../../noten-lesen/_lib/ranges";
import { writtenPitchToMidi } from "../../../noten-lesen/_lib/pitch";
import {
  getRawFingeringEntry,
  judgeFingering,
  splitFingerings,
  merkhilfeFor,
  slideTokenMatches,
} from "../fingering-lookup";
import { griffeAdvancedDisplayMidiRange } from "../pitch-range";
import type { GriffeInstrumentId } from "../types";

const p = (
  letter: WrittenPitch["letter"],
  octave: number,
  alter: -1 | 0 | 1 = 0,
): WrittenPitch => ({ letter, octave, alter });

function griffe(inst: GriffeInstrumentId, midi: number): string[] {
  const entry = getRawFingeringEntry(inst, midiToWrittenPitch(midi));
  expect(entry).not.toBeNull();
  return entry!.variants.map((v) => v.join(""));
}

/** Halbtöne über dem Grundton: 2. bis 12. Naturton, ohne den zu tiefen 7. und 11. */
const PARTIALS = [12, 19, 24, 28, 31, 36, 38, 40, 43];
const VALVE_SEMITONES: Record<string, number> = { 1: 2, 2: 1, 3: 3, 4: 5 };

describe.each([
  // Grundton in der Notation, in der das Instrument gelesen wird.
  ["horn_f", 36, 3],
  ["tenorhorn", 34, 3],
  ["tuba", 22, 4],
] as const)("Grifftabelle %s", (inst, fundamental, valves) => {
  const { lo, hi } = griffeAdvancedDisplayMidiRange(inst);
  const midis = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);

  it.each(midis)("%i liegt mit jedem Griff auf einem Naturton", (midi) => {
    for (const variant of griffe(inst, midi)) {
      const pressed = [...variant].filter((v) => v !== "0");
      expect(pressed.every((v) => Number(v) <= valves)).toBe(true);
      const sum = pressed.reduce((acc, v) => acc + VALVE_SEMITONES[v]!, 0);
      expect(PARTIALS).toContain(midi + sum - fundamental);
    }
  });
});

describe("Standardgriffe", () => {
  it("F-Horn, G3 bis G5 chromatisch wie in der gedruckten Tabelle", () => {
    const standard = Array.from(
      { length: 25 },
      (_, i) => griffe("horn_f", 55 + i)[0],
    );
    expect(standard.join(" ")).toBe(
      "0 23 12 1 2 0 12 1 2 0 1 2 0 23 12 1 2 0 2 0 2 0 1 2 0",
    );
  });

  it("Tenorhorn: E2 bis F3", () => {
    const standard = Array.from(
      { length: 14 },
      (_, i) => griffe("tenorhorn", 40 + i)[0],
    );
    expect(standard.join(" ")).toBe("123 13 23 12 1 2 0 123 13 23 12 1 2 0");
  });

  it("B-Tuba: F2 und B1 sind offen, C2 geht mit 4 oder 1+3", () => {
    expect(griffe("tuba", 41)).toEqual(["0"]);
    expect(griffe("tuba", 34)).toEqual(["0"]);
    expect(griffe("tuba", 36)).toEqual(["4", "13"]);
  });

  it("Tuba nimmt 1+3 und 4 als regulär, Tenorhorn kennt kein viertes Ventil", () => {
    const c2 = p("C", 2);
    expect(judgeFingering("tuba", c2, ["1", "3"])).toBe("regular");
    expect(judgeFingering("tuba", c2, ["4"])).toBe("regular");
    const c3 = p("C", 3);
    expect(judgeFingering("tenorhorn", c3, ["4"])).toBe("wrong");
  });
});

describe("Hilfsgriffe", () => {
  it("unterscheidet regulär, Hilfsgriff und falsch", () => {
    const a4 = p("A", 4);
    expect(judgeFingering("trumpet_bb", a4, ["1", "2"])).toBe("regular");
    expect(judgeFingering("trumpet_bb", a4, ["3"])).toBe("hilfsgriff");
    expect(judgeFingering("trumpet_bb", a4, ["2"])).toBe("wrong");
  });

  it("Tuba: 4 und 1+3 sind nur dort gleichwertig, wo 4 der Standard ist", () => {
    // Geschrieben C3 klingt auf der B-Tuba wie Konzert C3 + 12 in der Tabelle.
    expect(splitFingerings("tuba", p("C", 3))).toEqual({
      regular: [["1"]],
      hilfsgriffe: [["1", "3"], ["4"]],
    });
  });
});

describe("Trompete — hohe Lage", () => {
  it.each([
    [75, ["2"]],
    [85, ["1", "2"]],
    [86, ["1"]],
    [87, ["2"]],
    [88, []],
  ])("MIDI %i hat den üblichen Griff", (midi, fingering) => {
    const pitch = midiToWrittenPitch(midi);
    expect(judgeFingering("trumpet_bb", pitch, fingering)).toBe("regular");
  });
});

describe("Posaune — Zugpositionen und Register-Token", () => {
  it("neutraler Platz wird akzeptiert, wenn die Register-Variante erwartet wird", () => {
    expect(slideTokenMatches("2+", "2")).toBe(true);
    expect(slideTokenMatches("2+", "2+")).toBe(true);
    expect(slideTokenMatches("3+", "3")).toBe(true);
    expect(slideTokenMatches("2-", "2")).toBe(true);
  });

  it("einseitig: erwarteter neutraler Platz akzeptiert keine Register-Token", () => {
    expect(slideTokenMatches("2", "2+")).toBe(false);
    expect(slideTokenMatches("2", "2-")).toBe(false);
    expect(slideTokenMatches("2+", "3")).toBe(false);
    // Quartventil-Token nur exakt.
    expect(slideTokenMatches("*1", "1")).toBe(false);
    expect(slideTokenMatches("*1", "*1")).toBe(true);
  });

  it("G4 (erwartet 2+) akzeptiert im Spiel auch den neutralen 2. Platz", () => {
    const g4 = p("G", 4);
    expect(judgeFingering("trombone", g4, ["2"])).toBe("regular");
    expect(judgeFingering("trombone", g4, ["2+"])).toBe("regular");
    expect(judgeFingering("trombone", g4, ["4"])).toBe("hilfsgriff");
  });

  it("erwarteter neutraler Platz lehnt Register-Eingaben ab", () => {
    const b2 = p("H", 2, -1); // B2 → 1. Zug
    expect(judgeFingering("trombone", b2, ["1"])).toBe("regular");
    expect(judgeFingering("trombone", b2, ["1+"])).toBe("wrong");
  });

  it("Stichproben: B2 → 1, E2 → 7, C4 → 3", () => {
    expect(
      getRawFingeringEntry("trombone", p("H", 2, -1))!.variants[0],
    ).toEqual(["1"]);
    expect(getRawFingeringEntry("trombone", p("E", 2))!.variants[0]).toEqual([
      "7",
    ]);
    expect(getRawFingeringEntry("trombone", p("C", 4))!.variants[0]).toEqual([
      "3",
    ]);
  });

  it("Ges4 hat den 5. Platz als Alternative (3+ bleibt Standard)", () => {
    const entry = getRawFingeringEntry("trombone", p("G", 4, -1));
    expect(entry!.variants).toEqual([["3+"], ["5"]]);
  });
});

describe("Trompete — C-Stimme-Transposition", () => {
  it("Konzert-C4 wird mit dem B-Stimm-Griff von D4 (1+3) aufgelöst", () => {
    const c4 = p("C", 4);
    expect(writtenPitchToMidi(c4)).toBe(60);
    const entry = getRawFingeringEntry("trumpet_c", c4);
    expect(entry!.variants[0]).toEqual(["1", "3"]);
  });

  it("Trompete in B liest denselben Ton ohne Verschiebung (C4 = offen)", () => {
    const entry = getRawFingeringEntry("trumpet_bb", p("C", 4));
    expect(entry!.variants[0]).toEqual(["0"]);
  });
});

describe("merkhilfeFor — keine internen pitchKeys im Text", () => {
  const RAW_KEY_PATTERN = /[A-H]\d-?\d/; // z. B. „E40“ oder „H2-1“

  it.each([
    ["trombone", p("E", 4)],
    ["trombone", p("E", 3, -1)],
    ["tuba", p("C", 3)],
    ["horn_f", p("C", 4)],
    ["tenorhorn", p("C", 3)],
    ["trumpet_c", p("C", 4)],
    ["trumpet_bb", p("F", 4, 1)],
  ] as const)("%s: freundliches Label statt pitchKey", (inst, pitch) => {
    const text = merkhilfeFor(inst, pitch);
    expect(text.length).toBeGreaterThan(0);
    expect(RAW_KEY_PATTERN.test(text)).toBe(false);
  });

  it("nutzt den deutschen Tonnamen (z. B. Es)", () => {
    const text = merkhilfeFor("trombone", p("E", 3, -1));
    expect(text).toContain("Es");
    expect(text).not.toContain("E3-1");
  });
});
