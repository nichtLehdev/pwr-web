import { midi } from "./catalogue";
import type { Chorale, MelodyBar } from "./types";

export type Tone = {
  key: string;
  start: number;
  duration: number;
  /** Stelle der Note im Lied, Pausen mitgezählt. */
  note: number;
};

/** Klingende Tonhöhe in Hertz (a1 = 440 Hz). */
export function frequency(key: string): number {
  return 440 * 2 ** ((midi(key) - 69) / 12);
}

/** Viertel pro Minute: Halbe- und Ganze-Metren laufen flüssiger, 6/8 wiegt. */
function quartersPerMinute(time: string): number {
  const [count, unit] = time.split("/").map(Number);
  if (unit === 2) return 160;
  if (unit === 8) return 66;
  return count !== undefined && count >= 6 ? 150 : 108;
}

/** Tonfolge in Sekunden; übergebundene Noten werden ein Ton, Wiederholungen entfallen. */
export function toneSequence(song: Chorale, bars: MelodyBar[]): Tone[] {
  const secondsPerBeat = 60 / quartersPerMinute(song.time);
  const tones: Tone[] = [];
  let time = 0;
  let tied = false;
  for (const [index, note] of bars.flatMap((bar) => bar.notes).entries()) {
    const duration = note.beats * secondsPerBeat;
    const last = tones.at(-1);
    if (note.key !== null) {
      if (tied && last) last.duration += duration;
      else tones.push({ key: note.key, start: time, duration, note: index });
    }
    tied = note.tie;
    time += duration;
  }
  return tones;
}
