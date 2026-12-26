import { TRPCError } from "@trpc/server";
import type { Prisma } from "~/generated/prisma/client";
import {
  replayChorales,
  variantSettings,
  type SongPlay,
} from "@/app/spiele/(spiel)/choraele/_lib/replay";
import { LIVES } from "@/app/spiele/(spiel)/choraele/_lib/round";
import {
  clearOldRuns,
  finishRun,
  type EndlessDb,
  type ReportResult,
} from "./endless";

type ChoraleState = { seed: number; plays: SongPlay[] };

/** Schneller kann niemand Noten sehen, antworten und weitertippen. */
const MIN_MS_PER_SONG = 1000;

export async function startChoraleRun(
  db: EndlessDb,
  profileId: string,
  variant: string,
) {
  if (!variantSettings(variant)) throw new TRPCError({ code: "BAD_REQUEST" });
  await clearOldRuns(db, profileId);
  const seed = Math.floor(Math.random() * 2 ** 31);
  const run = await db.gameEndlessRun.create({
    data: {
      profileId,
      game: "choraele",
      variant,
      hearts: LIVES,
      state: {
        seed,
        plays: [],
      } satisfies ChoraleState as Prisma.InputJsonValue,
    },
    select: { id: true },
  });
  return { runId: run.id, seed };
}

/** Lieder anhängen und den ganzen Lauf neu zählen; das letzte Lied schließt ihn ab. */
export async function reportChorales(
  db: EndlessDb,
  profileId: string,
  input: { runId: string; from: number; plays: SongPlay[] },
): Promise<ReportResult> {
  const run = await db.gameEndlessRun.findFirst({
    where: { id: input.runId, profileId, game: "choraele" },
  });
  if (!run) return { status: "invalid", reason: "Dieser Lauf ist abgelaufen." };
  const state = run.state as unknown as ChoraleState;
  if (input.from > state.plays.length) {
    return { status: "invalid", reason: "Antworten in falscher Reihenfolge." };
  }
  // Kam nur die letzte Antwort nicht an, schickt das Gerät Bekanntes noch einmal.
  const fresh = input.plays.slice(state.plays.length - input.from);
  const plays = [...state.plays, ...fresh];
  const result = replayChorales(run.variant, state.seed, plays);
  const elapsed = Date.now() - run.startedAt.getTime();
  if (!result || elapsed < plays.length * MIN_MS_PER_SONG) {
    await db.gameEndlessRun.delete({ where: { id: run.id } });
    return {
      status: "invalid",
      reason: result
        ? "Das Tempo passt nicht zu einem echten Lauf. Dieser Lauf zählt nicht."
        : "Die Antworten passen nicht zu diesem Lauf. Er zählt nicht.",
    };
  }
  if (result.finished) {
    return finishRun(db, profileId, run, result.score, {
      seed: state.seed,
      plays,
    });
  }
  await db.gameEndlessRun.update({
    where: { id: run.id },
    data: {
      score: result.score,
      hearts: result.lives,
      lastReportAt: new Date(),
      state: {
        ...state,
        plays,
      } satisfies ChoraleState as Prisma.InputJsonValue,
    },
  });
  return {
    status: "running",
    score: result.score,
    hearts: result.lives,
    pitches: [],
  };
}
