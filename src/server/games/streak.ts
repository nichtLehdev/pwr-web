import { berlinDayKey } from "@/lib/berlin-time";

export const STREAK_WINDOW_DAYS = 120;
const DAY_MS = 24 * 60 * 60 * 1000;

export function streakWindowStart(now: Date): Date {
  return new Date(now.getTime() - STREAK_WINDOW_DAYS * DAY_MS);
}

/** Tage in Folge nach deutschem Kalender; heute darf noch fehlen, gestern nicht. */
export function streakOf(playedAt: readonly Date[], now: Date): number {
  const days = new Set(playedAt.map(berlinDayKey));
  // Mittags gerechnet, damit die Zeitumstellung keinen Tag verschluckt.
  const noon = Date.parse(`${berlinDayKey(now)}T12:00:00Z`);
  const dayBack = (offset: number) => berlinDayKey(noon - offset * DAY_MS);
  let offset = days.has(dayBack(0)) ? 0 : 1;
  let streak = 0;
  while (days.has(dayBack(offset))) {
    streak++;
    offset++;
  }
  return streak;
}
