/** Merklieder: Titel aus dem Choral-Katalog, dessen erste zwei Töne das Intervall sind. */
type Interval = {
  semitones: number;
  label: string;
  article: "ein" | "eine";
  up?: string;
  down?: string;
};

export const INTERVALS = {
  prime: {
    semitones: 0,
    label: "Prime",
    article: "eine",
    up: "Nun komm, der Heiden Heiland",
  },
  "kleine-sekunde": {
    semitones: 1,
    label: "Kleine Sekunde",
    article: "eine",
    up: "Schneeflöckchen, Weißröckchen",
    down: "Vom Himmel hoch, da komm ich her",
  },
  "grosse-sekunde": {
    semitones: 2,
    label: "Große Sekunde",
    article: "eine",
    up: "Stille Nacht, heilige Nacht",
    down: "Fröhliche Weihnacht überall",
  },
  "kleine-terz": {
    semitones: 3,
    label: "Kleine Terz",
    article: "eine",
    up: "Macht hoch die Tür",
    down: "Tochter Zion, freue dich",
  },
  "grosse-terz": {
    semitones: 4,
    label: "Große Terz",
    article: "eine",
    up: "Wie soll ich dich empfangen",
    down: "Gott, heilger Schöpfer aller Stern",
  },
  quarte: {
    semitones: 5,
    label: "Quarte",
    article: "eine",
    up: "O Haupt voll Blut und Wunden",
    down: "Morgen, Kinder, wird's was geben",
  },
  tritonus: { semitones: 6, label: "Tritonus", article: "ein" },
  quinte: {
    semitones: 7,
    label: "Quinte",
    article: "eine",
    up: "Wie schön leuchtet der Morgenstern",
  },
  "kleine-sexte": { semitones: 8, label: "Kleine Sexte", article: "eine" },
  "grosse-sexte": {
    semitones: 9,
    label: "Große Sexte",
    article: "eine",
    up: "Jingle Bells",
  },
  "kleine-septime": { semitones: 10, label: "Kleine Septime", article: "eine" },
  "grosse-septime": { semitones: 11, label: "Große Septime", article: "eine" },
  oktave: { semitones: 12, label: "Oktave", article: "eine" },
} as const satisfies Record<string, Interval>;

export type IntervalId = keyof typeof INTERVALS;
export type IntervalMode = "up" | "down" | "harmonic";

/** Solange nur die großen drankommen, heißen sie schlicht „Terz“ usw. */
export function intervalLabel(id: IntervalId, plain = false): string {
  const { label } = INTERVALS[id];
  return plain ? label.replace(/^Große /, "") : label;
}

export function isIntervalId(value: string): value is IntervalId {
  return Object.hasOwn(INTERVALS, value);
}

/** Im Zusammenklang gibt es keine Reihenfolge, also auch kein Merklied. */
export function tuneFor(id: IntervalId, mode: IntervalMode): string | null {
  if (mode === "harmonic") return null;
  const interval: Interval = INTERVALS[id];
  return interval[mode] ?? null;
}
