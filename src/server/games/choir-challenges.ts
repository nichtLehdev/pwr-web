import { randomInt } from "node:crypto";
import { TRPCError } from "@trpc/server";
import type { PrismaClient } from "~/generated/prisma/client";
import {
  challengeEnd,
  CODE_ALPHABET,
  CODE_LENGTH,
  type ChallengePlayer,
  type ChallengeView,
} from "@/app/spiele/_lib/choir-challenge";
import { profileName } from "@/app/spiele/_lib/profiles/names";

type Db = Pick<
  PrismaClient,
  "gameChoirChallenge" | "gameChoirMember" | "gameResult" | "gameTaskReward"
>;

export const MAX_OWN_RUNNING = 5;
export const MAX_JOINED_RUNNING = 5;
export const MAX_MEMBERS = 200;
const DAY_MS = 24 * 60 * 60 * 1000;
/** So lange bleibt das Ergebnis nach dem Ende in der Übersicht. */
const SHOW_AFTER_END_MS = 14 * DAY_MS;
const KEEP_AFTER_END_MS = 90 * DAY_MS;

const include = {
  members: {
    orderBy: { joinedAt: "asc" },
    select: {
      id: true,
      profileId: true,
      profile: {
        select: {
          nameAdjective: true,
          nameNoun: true,
          color: true,
          inRankings: true,
        },
      },
    },
  },
} as const;

type Row = {
  id: string;
  code: string;
  name: string;
  ownerId: string;
  startsAt: Date;
  endsAt: Date;
  members: {
    id: string;
    profileId: string;
    profile: {
      nameAdjective: string;
      nameNoun: string;
      color: string;
      inRankings: boolean;
    };
  }[];
};

type Viewer = { userId: string; profileId: string | null };

/** XP seit dem Start der Challenge, auch wer später einsteigt, bringt alles mit. */
async function xpByProfile(db: Db, row: Row): Promise<Map<string, number>> {
  const xp = new Map<string, number>();
  const where = {
    profileId: { in: row.members.map((m) => m.profileId) },
    createdAt: { gte: row.startsAt, lt: row.endsAt },
  };
  const [results, rewards] = await Promise.all([
    db.gameResult.groupBy({ by: ["profileId"], where, _sum: { xp: true } }),
    db.gameTaskReward.groupBy({ by: ["profileId"], where, _sum: { xp: true } }),
  ]);
  for (const r of [...results, ...rewards]) {
    if (r.profileId)
      xp.set(r.profileId, (xp.get(r.profileId) ?? 0) + (r._sum.xp ?? 0));
  }
  return xp;
}

function tableOf(
  row: Row,
  xp: Map<string, number>,
  viewer: Viewer,
): ChallengePlayer[] {
  const players = row.members
    .filter((m) => m.profile.inRankings)
    .map((m) => ({
      key: m.id,
      name: profileName(m.profile.nameAdjective, m.profile.nameNoun),
      color: m.profile.color,
      xp: xp.get(m.profileId) ?? 0,
      isMe: m.profileId === viewer.profileId,
    }))
    .sort((a, b) => b.xp - a.xp);
  return players.map((player) => ({
    ...player,
    place: 1 + players.filter((other) => other.xp > player.xp).length,
  }));
}

export async function viewOf(
  db: Db,
  row: Row,
  viewer: Viewer,
  now = new Date(),
): Promise<ChallengeView> {
  const joined = row.members.some((m) => m.profileId === viewer.profileId);
  const xp = joined ? await xpByProfile(db, row) : new Map<string, number>();
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    members: row.members.length,
    table: joined ? tableOf(row, xp, viewer) : null,
    myXp: xp.get(viewer.profileId ?? "") ?? 0,
    endsAt: row.endsAt.toISOString(),
    over: row.endsAt <= now,
    isOwner: row.ownerId === viewer.userId,
    joined,
  };
}

export async function listChallenges(db: Db, viewer: Viewer, now = new Date()) {
  const rows = await db.gameChoirChallenge.findMany({
    where: {
      endsAt: { gt: new Date(now.getTime() - SHOW_AFTER_END_MS) },
      OR: [
        { ownerId: viewer.userId },
        ...(viewer.profileId
          ? [{ members: { some: { profileId: viewer.profileId } } }]
          : []),
      ],
    },
    orderBy: { endsAt: "desc" },
    include,
  });
  return Promise.all(rows.map((row) => viewOf(db, row, viewer, now)));
}

export async function challengeByCode(db: Db, viewer: Viewer, code: string) {
  const row = await db.gameChoirChallenge.findUnique({
    where: { code },
    include,
  });
  return row ? viewOf(db, row, viewer) : null;
}

function newCode(): string {
  let code = "";
  for (let i = 0; i < CODE_LENGTH; i++)
    code += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  return code;
}

export async function createChallenge(
  db: Db,
  userId: string,
  input: {
    name: string;
    weeks: number;
  },
  now = new Date(),
): Promise<{ code: string }> {
  await db.gameChoirChallenge.deleteMany({
    where: { endsAt: { lt: new Date(now.getTime() - KEEP_AFTER_END_MS) } },
  });
  const running = await db.gameChoirChallenge.count({
    where: { ownerId: userId, endsAt: { gt: now } },
  });
  if (running >= MAX_OWN_RUNNING) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: `Du hast schon ${MAX_OWN_RUNNING} laufende Wettbewerbe. Mehr gehen nicht.`,
    });
  }
  // Bei Hunderten Millionen Codes trifft ein zweiter Versuch praktisch immer.
  for (let attempt = 0; attempt < 3; attempt++) {
    const code = newCode();
    const { count } = await db.gameChoirChallenge.createMany({
      data: [
        {
          code,
          name: input.name,
          ownerId: userId,
          startsAt: now,
          endsAt: challengeEnd(now, input.weeks),
        },
      ],
      skipDuplicates: true,
    });
    if (count > 0) return { code };
  }
  throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
}

export async function joinChallenge(
  db: Db,
  profileId: string,
  code: string,
  now = new Date(),
): Promise<void> {
  const row = await db.gameChoirChallenge.findUnique({
    where: { code },
    select: { id: true, endsAt: true, _count: { select: { members: true } } },
  });
  if (!row) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "Diesen Code gibt es nicht.",
    });
  }
  if (row.endsAt <= now) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Dieser Wettbewerb ist schon vorbei.",
    });
  }
  if (row._count.members >= MAX_MEMBERS) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Bei diesem Wettbewerb ist kein Platz mehr frei.",
    });
  }
  const others = await db.gameChoirMember.count({
    where: {
      profileId,
      challengeId: { not: row.id },
      challenge: { endsAt: { gt: now } },
    },
  });
  if (others >= MAX_JOINED_RUNNING) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: `Du machst schon bei ${MAX_JOINED_RUNNING} Wettbewerben mit. Mehr gehen nicht.`,
    });
  }
  await db.gameChoirMember.createMany({
    data: [{ challengeId: row.id, profileId }],
    skipDuplicates: true,
  });
}
