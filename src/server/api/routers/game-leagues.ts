import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { leagueStanding } from "@/server/games/leagues";
import { evaluateTasks } from "@/server/games/tasks";
import { createTRPCRouter, protectedProcedure } from "../trpc";

export const gameLeaguesRouter = createTRPCRouter({
  standing: protectedProcedure
    .input(z.object({ profileId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const owned = await ctx.db.gameProfile.findFirst({
        where: { id: input.profileId, userId: ctx.session.user.id },
        select: { id: true },
      });
      if (!owned) throw new TRPCError({ code: "NOT_FOUND" });
      return leagueStanding(ctx.db, input.profileId);
    }),

  tasks: protectedProcedure
    .input(z.object({ profileId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const owned = await ctx.db.gameProfile.findFirst({
        where: { id: input.profileId, userId: ctx.session.user.id },
        select: { id: true },
      });
      if (!owned) throw new TRPCError({ code: "NOT_FOUND" });
      return evaluateTasks(ctx.db, input.profileId);
    }),
});
