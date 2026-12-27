import { TRPCError } from "@trpc/server";
import { z } from "zod";
import type { PrismaClient } from "~/generated/prisma/client";
import {
  CHALLENGE_WEEKS,
  CODE_LENGTH,
  NAME_MAX,
  normalizeCode,
} from "@/app/spiele/_lib/choir-challenge";
import {
  challengeByCode,
  createChallenge,
  joinChallenge,
  listChallenges,
} from "@/server/games/choir-challenges";
import { createTRPCRouter, protectedProcedure } from "../trpc";

const profileIdSchema = z.string().uuid();
const codeSchema = z
  .string()
  .max(40)
  .transform(normalizeCode)
  .pipe(z.string().length(CODE_LENGTH, "Ein Code hat sechs Zeichen."));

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
      z.object({
        name: z.string().trim().min(2).max(NAME_MAX),
        weeks: z.union(CHALLENGE_WEEKS.map((w) => z.literal(w))),
      }),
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
});
