import { sameOpening } from "./catalogue";
import type { Chorale } from "./types";

export type AnswerResult =
  | { kind: "right"; by: "number" | "name" }
  /** Der Anfang passt auf mehrere Lieder, z. B. „Vom Himmel hoch“. */
  | { kind: "ambiguous" }
  | { kind: "wrong" };

export function normalizeTitle(text: string): string {
  return text
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/['’`´]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** „147“, „EG 147“, „eg147“, „Nr. 147“. */
export function parseHymnalNumber(text: string): number | null {
  const match = /^\s*(?:eg|nr\.?|eg\s+nr\.?)?\s*(\d{1,3})\s*$/i.exec(text);
  return match ? Number(match[1]) : null;
}

function editDistance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(
        row[j]! + 1,
        next[j - 1]! + 1,
        row[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
    row = next;
  }
  return row[b.length]!;
}

/** Tippfehler: etwa einer je sechs Buchstaben. */
function closeEnough(a: string, b: string): boolean {
  return editDistance(a, b) <= Math.floor(Math.min(a.length, b.length) / 6);
}

export function acceptedNumbers(song: Chorale): number[] {
  if (song.eg === null) return [];
  return [song.eg, ...(song.sameMelody ?? []).map((entry) => entry.eg)];
}

function acceptedTitles(song: Chorale): string[] {
  return [
    song.title,
    ...(song.aliases ?? []),
    ...(song.sameMelody ?? []).map((entry) => entry.title),
  ].map(normalizeTitle);
}

/** Kurzformen gelten ab zwei Wörtern, sonst träfe „Der“ oder „Vom“ schon. */
function isUsableShortForm(input: string): boolean {
  return input.length >= 7 && input.includes(" ");
}

function matchesTitle(input: string, title: string): "full" | "start" | null {
  if (closeEnough(input, title)) return "full";
  // Mehr getippt als der Titel: „Macht hoch die Tür, die Tor macht weit“.
  if (
    isUsableShortForm(title) &&
    input.length > title.length &&
    closeEnough(input.slice(0, title.length), title)
  ) {
    return "full";
  }
  if (
    isUsableShortForm(input) &&
    input.length < title.length &&
    // Nur ganze Wörter: Danach muss im Titel ein Leerzeichen folgen.
    title
      .split(" ")
      .some((_, i, words) =>
        closeEnough(input, words.slice(0, i + 1).join(" ")),
      )
  ) {
    return "start";
  }
  return null;
}

function bestTitleMatch(input: string, song: Chorale): "full" | "start" | null {
  const matches = acceptedTitles(song).map((t) => matchesTitle(input, t));
  if (matches.includes("full")) return "full";
  return matches.includes("start") ? "start" : null;
}

export function matchesNumber(text: string, song: Chorale): boolean {
  const number = parseHymnalNumber(text);
  return number !== null && acceptedNumbers(song).includes(number);
}

export function matchTitle(
  text: string,
  song: Chorale,
  pool: readonly Chorale[],
): AnswerResult {
  const input = normalizeTitle(text);
  if (input === "") return { kind: "wrong" };
  const match = bestTitleMatch(input, song);
  if (match === null) return { kind: "wrong" };
  if (
    match === "start" &&
    pool.some((other) => other.id !== song.id && bestTitleMatch(input, other))
  ) {
    return { kind: "ambiguous" };
  }
  return { kind: "right", by: "name" };
}

/**
 * Prüft eine getippte Antwort: Nummer oder Name. Beginnt ein anderes Lied in den
 * offenen Takten genauso, ist auch dieses richtig; `song` nennt das erkannte Lied.
 */
export function matchAnswer(
  text: string,
  song: Chorale,
  pool: readonly Chorale[],
  shownBars: number,
): AnswerResult & { song: Chorale } {
  const candidates = [
    song,
    ...pool.filter(
      (other) => other.id !== song.id && sameOpening(song, other, shownBars),
    ),
  ];
  for (const candidate of candidates) {
    if (matchesNumber(text, candidate)) {
      return { kind: "right", by: "number", song: candidate };
    }
  }
  if (parseHymnalNumber(text) !== null) return { kind: "wrong", song };

  let ambiguous: Chorale | null = null;
  for (const candidate of candidates) {
    const result = matchTitle(text, candidate, pool);
    if (result.kind === "right") return { ...result, song: candidate };
    if (result.kind === "ambiguous") ambiguous ??= candidate;
  }
  return ambiguous
    ? { kind: "ambiguous", song: ambiguous }
    : { kind: "wrong", song };
}
