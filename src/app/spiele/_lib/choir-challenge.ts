import { weekEndOf, weekStartOf } from "./leagues";

export const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // ohne I/L/O/0/1
export const CODE_LENGTH = 6;
export const XP_GOALS = [500, 1000, 2500, 5000, 10000] as const;
export const CHALLENGE_WEEKS = [1, 2, 4] as const;
export const MAX_CHORALES = 5;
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

export type ChallengeView = {
  id: string;
  code: string;
  name: string;
  goalXp: number | null;
  /** Alle zusammen. Was Einzelne beigetragen haben, sieht nur jede:r selbst. */
  xp: number;
  members: number;
  chorales: { id: string; known: number; knownByMe: boolean }[];
  endsAt: string;
  over: boolean;
  isOwner: boolean;
  joined: boolean;
  myXp: number;
};

/** 0 bis 100: XP gegen das Ziel, sonst geübte Choräle aller Mitmachenden. */
export function challengePercent(view: ChallengeView): number {
  const target = view.goalXp ?? view.members * view.chorales.length;
  if (target === 0) return 0;
  const done = view.goalXp
    ? view.xp
    : view.chorales.reduce((sum, c) => sum + c.known, 0);
  return Math.min(100, Math.floor((100 * done) / target));
}
