import type { MelodyBar, MelodyNote } from "./types";

/** Vorzeichen je Tonart, wie sie in `chorales.ts` vorkommen. */
const KEY_ACCIDENTALS: Record<string, Record<string, string>> = {
  C: {},
  F: { b: "b" },
  Bb: { b: "b", e: "b" },
  Eb: { b: "b", e: "b", a: "b" },
  Ab: { b: "b", e: "b", a: "b", d: "b" },
  G: { f: "#" },
  D: { f: "#", c: "#" },
};

const DURATIONS: Record<string, { duration: string; beats: number }> = {
  w: { duration: "w", beats: 4 },
  h: { duration: "h", beats: 2 },
  q: { duration: "q", beats: 1 },
  e: { duration: "8", beats: 0.5 },
  s: { duration: "16", beats: 0.25 },
};

const NOTE = /^(r|_?[a-gA-G])([#&=]?)([whqes])(\.?)(~?)('?)$/;

function parseNote(token: string, accidentals: Record<string, string>) {
  const match = NOTE.exec(token);
  if (!match) throw new Error(`Unbekanntes Zeichen in der Melodie: ${token}`);
  const [, pitch = "", mark = "", length = "", dot, tie, breath] = match;
  const { duration, beats } = DURATIONS[length]!;

  let key: string | null = null;
  if (pitch !== "r") {
    const letter = pitch.slice(-1).toLowerCase();
    const octave = pitch.startsWith("_")
      ? 3
      : pitch === pitch.toUpperCase()
        ? 5
        : 4;
    const accidental =
      mark === ""
        ? (accidentals[letter] ?? "")
        : mark === "#"
          ? "#"
          : mark === "&"
            ? "b"
            : "";
    key = `${letter}${accidental}/${octave}`;
  }

  return {
    key,
    duration,
    dotted: Boolean(dot),
    beats: dot ? beats * 1.5 : beats,
    tie: Boolean(tie),
    breath: Boolean(breath),
  } satisfies MelodyNote;
}

/** Liest die Kurzschrift aus `chorales.ts` (dort beschrieben). */
export function parseMelody(notes: string, key: string): MelodyBar[] {
  const accidentals = KEY_ACCIDENTALS[key];
  if (!accidentals) throw new Error(`Unbekannte Tonart: ${key}`);

  const bars: MelodyBar[] = [];
  for (const text of notes.split("|")) {
    let bar: MelodyBar = { notes: [] };
    for (const token of text.trim().split(/\s+/)) {
      if (token === "%") bar.doubleBar = true;
      else if (token === "(:") bar.repeatBegin = true;
      else if (token === ":") bar.repeatEnd = true;
      else if (token === "!fine") bar.fine = "end";
      else if (token === "!finex") bar.fine = "inline";
      else if (token === "!dc") bar.daCapo = true;
      else if (token.startsWith("[")) bar.time = token.slice(1, -1);
      else if (token.startsWith("{")) {
        // Klammer mitten im Takt: Der Takt zerfällt in zwei gezeichnete Teile.
        if (bar.notes.length > 0) {
          bars.push({ ...bar, openEnd: true });
          bar = { notes: [] };
        }
        bar.volta = token === "{1" ? "1" : "2";
      } else bar.notes.push(parseNote(token, accidentals));
    }
    bars.push(bar);
  }
  return bars;
}

export function beatsPerBar(time: string): number {
  const [count = 4, unit = 4] = time.split("/").map(Number);
  return (count * 4) / unit;
}

export function barBeats(bar: MelodyBar): number {
  return bar.notes.reduce((sum, note) => sum + note.beats, 0);
}
