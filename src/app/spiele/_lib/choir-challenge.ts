import { weekEndOf, weekStartOf } from "./leagues";

export const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // ohne I/L/O/0/1
export const CODE_LENGTH = 6;
export const CHALLENGE_WEEKS = [1, 2, 4] as const;
export const NAME_MAX = 60;

const DAY_MS = 24 * 60 * 60 * 1000;

/** Was jemand abtippt oder einfügt: Leerzeichen, Striche und Kleinschreibung sind egal. */
export function normalizeCode(input: string): string {
  return input.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

/** „K7M4PX“ liest sich vor als „K7M 4PX“. */
export function displayCode(code: string): string {
  return `${code.slice(0, 3)} ${code.slice(3)}`;
}

/**
 * Challenges enden in der Nacht nach einem Sonntag, passend zu Gottesdienst und Liga.
 * Wer sonntags startet, bekommt die folgende Woche dazu.
 */
export function challengeEnd(now: Date, weeks: number): Date {
  let end = weekEndOf(weekStartOf(now));
  if (end.getTime() - now.getTime() < DAY_MS) end = weekEndOf(end);
  for (let i = 1; i < weeks; i++) end = weekEndOf(end);
  return end;
}

/** Letzter Tag, an dem es zählt: das Ende selbst ist Montag 0 Uhr. */
export function lastDay(endsAt: Date): Date {
  return new Date(endsAt.getTime() - DAY_MS / 2);
}

export type ChallengePlayer = {
  key: string;
  name: string;
  color: string;
  xp: number;
  /** Bei gleich vielen XP derselbe Platz. */
  place: number;
  isMe: boolean;
};

export type ChallengeView = {
  id: string;
  code: string;
  name: string;
  members: number;
  /** Nur für Mitmachende, und ohne Profile, die nicht in Ranglisten stehen wollen. */
  table: ChallengePlayer[] | null;
  myXp: number;
  endsAt: string;
  over: boolean;
  isOwner: boolean;
  joined: boolean;
};

/** Die Spitze und die eigene Zeile, damit ein großer Chor nicht die Seite füllt. */
export function shortTable(
  table: ChallengePlayer[],
  top: number,
): ChallengePlayer[] {
  return table.filter((player, index) => index < top || player.isMe);
}
