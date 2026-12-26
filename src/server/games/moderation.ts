import type { PrismaClient } from "~/generated/prisma/client";
import { weekStartOf } from "@/app/spiele/_lib/leagues";
import { profileName } from "@/app/spiele/_lib/profiles/names";
import { BOARD_SIZE } from "./endless";
import { weeklyXp } from "./leagues";
import type { PlayerCardSource } from "./player-card";

type Db = Pick<
  PrismaClient,
  | "gameLeagueMember"
  | "gameEndlessBest"
  | "gameProfile"
  | "gameResult"
  | "gameTaskReward"
  | "$transaction"
>;

export type ModerationEntry = {
  source: PlayerCardSource;
  key: string;
  name: string;
  hidden: boolean;
  score: number;
  at: Date;
} & (
  | { source: "league"; tier: number; group: number }
  | { source: "board"; game: string; variant: string }
);

const profile = { select: { nameAdjective: true, nameNoun: true } } as const;

/**
 * Was gerade öffentlich zu sehen ist, dazu alles Ausgeblendete. Ohne Konto:
 * Zum Moderieren reicht der Spielname.
 */
export async function moderationEntries(
  db: Db,
  now = new Date(),
): Promise<ModerationEntry[]> {
  const weekStart = weekStartOf(now);
  const [members, lists, hiddenBests] = await Promise.all([
    db.gameLeagueMember.findMany({
      where: { weekStart, profile: { inRankings: true } },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        profileId: true,
        groupId: true,
        tier: true,
        hidden: true,
        createdAt: true,
        profile,
      },
    }),
    db.gameEndlessBest.groupBy({ by: ["game", "variant"] }),
    db.gameEndlessBest.findMany({
      where: { hidden: true },
      include: { profile },
    }),
  ]);
  const [xp, ...boards] = await Promise.all([
    weeklyXp(
      db,
      members.map((m) => m.profileId),
      weekStart,
    ),
    ...lists.map(({ game, variant }) =>
      db.gameEndlessBest.findMany({
        where: { game, variant, hidden: false, profile: { inRankings: true } },
        orderBy: [{ score: "desc" }, { achievedAt: "asc" }],
        take: BOARD_SIZE,
        include: { profile },
      }),
    ),
  ]);
  const groups = [...new Set(members.map((m) => m.groupId))];
  return [
    ...members.map((m) => ({
      source: "league" as const,
      key: m.id,
      name: profileName(m.profile.nameAdjective, m.profile.nameNoun),
      hidden: m.hidden,
      score: xp.get(m.profileId) ?? 0,
      at: m.createdAt,
      tier: m.tier,
      group: groups.indexOf(m.groupId) + 1,
    })),
    ...[...hiddenBests, ...boards.flat()].map((b) => ({
      source: "board" as const,
      key: b.id,
      name: profileName(b.profile.nameAdjective, b.profile.nameNoun),
      hidden: b.hidden,
      score: b.score,
      at: b.achievedAt,
      game: b.game,
      variant: b.variant,
    })),
  ];
}

/** `false`, wenn es den Eintrag nicht (mehr) gibt. */
export async function setEntryHidden(
  db: Pick<Db, "gameLeagueMember" | "gameEndlessBest">,
  source: PlayerCardSource,
  key: string,
  hidden: boolean,
): Promise<boolean> {
  const change = { where: { id: key }, data: { hidden } };
  const { count } =
    source === "league"
      ? await db.gameLeagueMember.updateMany(change)
      : await db.gameEndlessBest.updateMany(change);
  return count > 0;
}
