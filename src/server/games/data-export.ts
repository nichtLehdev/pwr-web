import type { PrismaClient } from "~/generated/prisma/client";
import { profileName } from "@/app/spiele/_lib/profiles/names";

type Db = Pick<PrismaClient, "gameProfile" | "gameResult">;

/** Alles, was die Spiele zu einem Konto speichern, für den Datenexport. */
export async function gameDataExport(db: Db, userId: string) {
  const [profiles, results] = await Promise.all([
    db.gameProfile.findMany({
      where: { userId },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        nameAdjective: true,
        nameNoun: true,
        color: true,
        instruments: true,
        progress: true,
        tier: true,
        inRankings: true,
        createdAt: true,
        updatedAt: true,
        leagueWeeks: {
          orderBy: { weekStart: "asc" },
          select: {
            weekStart: true,
            tier: true,
            outcome: true,
            hidden: true,
            createdAt: true,
          },
        },
        taskRewards: {
          orderBy: { createdAt: "asc" },
          select: { weekStart: true, taskKey: true, xp: true, createdAt: true },
        },
        endlessBests: {
          orderBy: { achievedAt: "asc" },
          select: {
            game: true,
            variant: true,
            score: true,
            replay: true,
            hidden: true,
            achievedAt: true,
          },
        },
        endlessRuns: {
          select: {
            game: true,
            variant: true,
            state: true,
            score: true,
            hearts: true,
            startedAt: true,
            lastReportAt: true,
          },
        },
      },
    }),
    db.gameResult.findMany({
      where: { userId },
      orderBy: { playedAt: "asc" },
      select: {
        id: true,
        profileId: true,
        game: true,
        score: true,
        maxScore: true,
        streak: true,
        durationMs: true,
        meta: true,
        xp: true,
        playedAt: true,
        createdAt: true,
      },
    }),
  ]);
  return {
    profiles: profiles.map(({ nameAdjective, nameNoun, ...profile }) => ({
      name: profileName(nameAdjective, nameNoun),
      ...profile,
    })),
    results,
  };
}
