import { TRPCError } from "@trpc/server";
import { z } from "zod";
import type { PrismaClient } from "~/generated/prisma/client";
import { CATALOGUE } from "@/app/spiele/(spiel)/choraele/_lib/catalogue";
import {
  CHALLENGE_WEEKS,
  CODE_LENGTH,
  MAX_CHORALES,
  NAME_MAX,
  normalizeCode,
  XP_GOALS,
} from "@/app/spiele/_lib/choir-challenge";
import {
  challengeByCode,
  createChallenge,
  joinChallenge,
  listChallenges,
  recordPractice,
} from "@/server/games/choir-challenges";
import { createTRPCRouter, protectedProcedure } from "../trpc";

const profileIdSchema = z.string().uuid();
const codeSchema = z
  .string()
  .max(40)
  .transform(normalizeCode)
  .pipe(z.string().length(CODE_LENGTH, "Ein Code hat sechs Zeichen."));
const choraleIds = new Set(CATALOGUE.map((song) => song.id));

async function assertOwned(
  db: Pick<PrismaClient, "gameProfile">,
  userId: string,
  profileId: string,
) {
  const owned = await db.gameProfile.findFirst({
    where: { id: profileId, userId },
    select: { id: true },
  });
  if (!owned) throw new TRPCError({ code: "NOT_FOUND" });
}

export const gameChoirRouter = createTRPCRouter({
  /** Eigene und mitgemachte Challenges; ohne Profil nur die eigenen. */
  list: protectedProcedure
    .input(z.object({ profileId: profileIdSchema.nullable() }))
    .query(async ({ ctx, input }) => {
      const userId = ctx.session.user.id;
      if (input.profileId) await assertOwned(ctx.db, userId, input.profileId);
      return listChallenges(ctx.db, { userId, profileId: input.profileId });
    }),

  byCode: protectedProcedure
    .input(
      z.object({ code: codeSchema, profileId: profileIdSchema.nullable() }),
    )
    .query(async ({ ctx, input }) => {
      const userId = ctx.session.user.id;
      if (input.profileId) await assertOwned(ctx.db, userId, input.profileId);
      return challengeByCode(
        ctx.db,
        { userId, profileId: input.profileId },
        input.code,
      );
    }),

  create: protectedProcedure
    .input(
      z
        .object({
          name: z.string().trim().min(2).max(NAME_MAX),
          weeks: z.union(CHALLENGE_WEEKS.map((w) => z.literal(w))),
          goalXp: z.union(XP_GOALS.map((g) => z.literal(g))).nullable(),
          chorales: z
            .array(z.string().refine((id) => choraleIds.has(id)))
            .max(MAX_CHORALES)
            .transform((ids) => [...new Set(ids)]),
        })
        // Entweder XP sammeln oder Choräle üben.
        .refine((v) => (v.goalXp === null) === v.chorales.length > 0),
    )
    .mutation(({ ctx, input }) =>
      createChallenge(ctx.db, ctx.session.user.id, input),
    ),

  join: protectedProcedure
    .input(z.object({ code: codeSchema, profileId: profileIdSchema }))
    .mutation(async ({ ctx, input }) => {
      await assertOwned(ctx.db, ctx.session.user.id, input.profileId);
      await joinChallenge(ctx.db, input.profileId, input.code);
      return { joined: true };
    }),

  leave: protectedProcedure
    .input(z.object({ id: z.string().uuid(), profileId: profileIdSchema }))
    .mutation(async ({ ctx, input }) => {
      await assertOwned(ctx.db, ctx.session.user.id, input.profileId);
      await ctx.db.gameChoirMember.deleteMany({
        where: { challengeId: input.id, profileId: input.profileId },
      });
      return { left: true };
    }),

  remove: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const { count } = await ctx.db.gameChoirChallenge.deleteMany({
        where: { id: input.id, ownerId: ctx.session.user.id },
      });
      if (count === 0) throw new TRPCError({ code: "NOT_FOUND" });
      return { removed: true };
    }),

  practised: protectedProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        profileId: profileIdSchema,
        chorales: z.array(z.string().max(40)).max(MAX_CHORALES),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      await assertOwned(ctx.db, ctx.session.user.id, input.profileId);
      return recordPractice(ctx.db, input.profileId, input.id, input.chorales);
    }),
});
