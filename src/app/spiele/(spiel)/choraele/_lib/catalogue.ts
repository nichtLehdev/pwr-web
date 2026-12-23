import { CHORALES } from "./chorales";
import { barBeats, beatsPerBar, parseMelody } from "./parse-melody";
import type { Chorale, MelodyBar } from "./types";

/** Alle Lieder mit fertig gelesener Melodie. */
export const CATALOGUE: readonly Chorale[] = CHORALES.map(
  ({ notes, ...song }) => ({ ...song, bars: parseMelody(notes, song.key) }),
);

export const EXTRA_COUNT = CATALOGUE.filter((song) => song.eg === null).length;
export const HYMNAL_COUNT = CATALOGUE.length - EXTRA_COUNT;

export function songPool(extras: boolean): Chorale[] {
  return CATALOGUE.filter((song) => extras || song.eg !== null);
}

/** Wie viele Takte zu Beginn offen liegen (ein Auftakt zählt nicht mit). */
export const OPENING_BARS = 2;

function hasUpbeat(song: Chorale): boolean {
  const first = song.bars[0];
  return first !== undefined && barBeats(first) < beatsPerBar(song.time);
}

/** Die ersten `count` vollen Takte samt Auftakt. */
export function openingBars(song: Chorale, count: number): MelodyBar[] {
  return song.bars.slice(0, count + (hasUpbeat(song) ? 1 : 0));
}

export function hasMoreBars(song: Chorale, count: number): boolean {
  return openingBars(song, count).length < song.bars.length;
}

const STEPS: Record<string, number> = {
  c: 0,
  d: 2,
  e: 4,
  f: 5,
  g: 7,
  a: 9,
  b: 11,
};

/** MIDI-Nummer zu einer VexFlow-Tonhöhe wie `bb/4`. */
export function midi(key: string): number {
  const step = STEPS[key[0]!] ?? 0;
  const shift = key[1] === "#" ? 1 : key[1] === "b" ? -1 : 0;
  return 12 * (Number(key.split("/")[1]) + 1) + step + shift;
}

/** Tonschritte und Längen, unabhängig von der Tonart. */
function outline(bars: MelodyBar[]): { step: number | null; beats: number }[] {
  let previous: number | null = null;
  return bars
    .flatMap((bar) => bar.notes)
    .map((note) => {
      if (note.key === null) return { step: null, beats: note.beats };
      const pitch = midi(note.key);
      const step = previous === null ? 0 : pitch - previous;
      previous = pitch;
      return { step, beats: note.beats };
    });
}

/** Klingen beide Lieder in den ersten `count` Takten gleich? */
export function sameOpening(a: Chorale, b: Chorale, count: number): boolean {
  const left = outline(openingBars(a, count));
  const right = outline(openingBars(b, count));
  return (
    left.length === right.length &&
    left.every(
      (note, i) =>
        note.step === right[i]!.step && note.beats === right[i]!.beats,
    )
  );
}

/** 0 bis 1: wie leicht sich zwei Melodieanfänge verwechseln lassen. */
export function similarity(a: Chorale, b: Chorale): number {
  const left = outline(openingBars(a, OPENING_BARS)).slice(0, 8);
  const right = outline(openingBars(b, OPENING_BARS)).slice(0, 8);
  const length = Math.min(left.length, right.length);
  let match = 0;
  for (let i = 0; i < length; i++) {
    const x = left[i]!;
    const y = right[i]!;
    if (x.beats === y.beats) match += 0.5;
    if (x.step === y.step) match += 0.5;
    else if (Math.sign(x.step ?? 0) === Math.sign(y.step ?? 0)) match += 0.25;
  }
  const melody = length > 0 ? match / length : 0;
  const frame =
    (a.time === b.time ? 0.5 : 0) +
    (a.key === b.key ? 0.25 : 0) +
    (hasUpbeat(a) === hasUpbeat(b) ? 0.25 : 0);
  return melody * 0.6 + frame * 0.4;
}
