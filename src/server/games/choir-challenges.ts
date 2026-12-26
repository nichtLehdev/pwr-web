import { randomInt } from "node:crypto";
import { TRPCError } from "@trpc/server";
import type { PrismaClient } from "~/generated/prisma/client";
import {
  challengeEnd,
  CODE_ALPHABET,
  CODE_LENGTH,
  type ChallengeView,
} from "@/app/spiele/_lib/choir-challenge";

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
  members: { select: { profileId: true, practised: true } },
} as const;

type Row = {
  id: string;
  code: string;
  name: string;
  ownerId: string;
  goalXp: number | null;
  chorales: string[];
  startsAt: Date;
  endsAt: Date;
  members: { profileId: string; practised: string[] }[];
};

type Viewer = { userId: string; profileId: string | null };

/** XP seit dem Start der Challenge, auch wer später einsteigt, bringt alles mit. */
async function xpByProfile(db: Db, row: Row): Promise<Map<string, number>> {
  const xp = new Map<string, number>();
  if (row.goalXp === null || row.members.length === 0) return xp;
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

export async function viewOf(
  db: Db,
  row: Row,
  viewer: Viewer,
  now = new Date(),
): Promise<ChallengeView> {
  const xp = await xpByProfile(db, row);
  const me = row.members.find((m) => m.profileId === viewer.profileId);
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    goalXp: row.goalXp,
    xp: [...xp.values()].reduce((sum, value) => sum + value, 0),
    members: row.members.length,
    chorales: row.chorales.map((id) => ({
      id,
      known: row.members.filter((m) => m.practised.includes(id)).length,
      knownByMe: me?.practised.includes(id) ?? false,
    })),
    endsAt: row.endsAt.toISOString(),
    over: row.endsAt <= now,
    isOwner: row.ownerId === viewer.userId,
    joined: Boolean(me),
    myXp: me ? (xp.get(me.profileId) ?? 0) : 0,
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
    goalXp: number | null;
    chorales: string[];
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
      message: `Mehr als ${MAX_OWN_RUNNING} laufende Challenges gehen nicht.`,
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
          goalXp: input.goalXp,
          chorales: input.chorales,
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
      message: "Diese Challenge ist schon vorbei.",
    });
  }
  if (row._count.members >= MAX_MEMBERS) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Diese Challenge ist voll.",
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
      message: `Du machst schon bei ${MAX_JOINED_RUNNING} Challenges mit.`,
    });
  }
  await db.gameChoirMember.createMany({
    data: [{ challengeId: row.id, profileId }],
    skipDuplicates: true,
  });
}

/** Erkannte Choräle dazunehmen; fremde Kennungen und Nachzügler zählen nicht. */
export async function recordPractice(
  db: Db,
  profileId: string,
  challengeId: string,
  chorales: string[],
  now = new Date(),
): Promise<{ counted: boolean }> {
  const member = await db.gameChoirMember.findUnique({
    where: { challengeId_profileId: { challengeId, profileId } },
    select: {
      id: true,
      practised: true,
      challenge: { select: { chorales: true, endsAt: true } },
    },
  });
  if (!member || member.challenge.endsAt <= now) return { counted: false };
  const practised = member.challenge.chorales.filter(
    (id) => member.practised.includes(id) || chorales.includes(id),
  );
  if (practised.length > member.practised.length) {
    await db.gameChoirMember.update({
      where: { id: member.id },
      data: { practised },
    });
  }
  return { counted: true };
}
