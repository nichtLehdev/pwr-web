import type { PrismaClient } from "~/generated/prisma/client";
import { weekStartOf } from "@/app/spiele/_lib/leagues";
import { profileName } from "@/app/spiele/_lib/profiles/names";
import { streakOf, streakWindowStart } from "./streak";

type Db = Pick<
  PrismaClient,
  "gameLeagueMember" | "gameEndlessBest" | "gameProfile" | "gameResult"
>;

export type PlayerCardSource = "league" | "board";

/** Nur wer den Eintrag selbst sehen kann, kommt darüber an die Karte. */
async function profileBehind(
  db: Db,
  viewerId: string,
  source: PlayerCardSource,
  key: string,
): Promise<string | null> {
  if (source === "board") {
    const best = await db.gameEndlessBest.findFirst({
      where: { id: key, hidden: false, profile: { inRankings: true } },
      select: { profileId: true },
    });
    return best?.profileId ?? null;
  }
  const member = await db.gameLeagueMember.findFirst({
    where: { id: key, hidden: false, profile: { inRankings: true } },
    select: { profileId: true, groupId: true, weekStart: true },
  });
  if (!member) return null;
  const sameGroup = await db.gameLeagueMember.findFirst({
    where: {
      groupId: member.groupId,
      weekStart: member.weekStart,
      profile: { userId: viewerId },
    },
    select: { id: true },
  });
  return sameGroup ? member.profileId : null;
}

/**
 * Öffentliche Spielkarte. Bewusst ohne Kennungen, Konto, Instrumente und Zeitpunkte:
 * Hinter vielen Profilen stehen Kinder.
 */
export async function playerCard(
  db: Db,
  viewerId: string,
  source: PlayerCardSource,
  key: string,
  now = new Date(),
) {
  const profileId = await profileBehind(db, viewerId, source, key);
  if (!profileId) return null;
  const [profile, week, results, bests] = await Promise.all([
    db.gameProfile.findUnique({
      where: { id: profileId },
      select: { nameAdjective: true, nameNoun: true, color: true, tier: true },
    }),
    db.gameLeagueMember.findUnique({
      where: {
        profileId_weekStart: { profileId, weekStart: weekStartOf(now) },
      },
      select: { tier: true },
    }),
    db.gameResult.findMany({
      where: { profileId, createdAt: { gte: streakWindowStart(now) } },
      select: { createdAt: true },
    }),
    db.gameEndlessBest.findMany({
      where: { profileId, hidden: false },
      orderBy: [{ game: "asc" }, { score: "desc" }],
      select: { game: true, variant: true, score: true },
    }),
  ]);
  if (!profile) return null;
  return {
    name: profileName(profile.nameAdjective, profile.nameNoun),
    color: profile.color,
    tier: week?.tier ?? profile.tier,
    streak: streakOf(
      results.map((r) => r.createdAt),
      now,
    ),
    bests: bests.map(({ game, variant, score }) => ({ game, variant, score })),
  };
}
