import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { createTRPCRouter, protectedProcedure } from "../trpc";
import {
  MAX_PROFILES,
  PROFILE_COLOR_IDS,
  PROFILE_INSTRUMENT_IDS,
} from "@/app/spiele/_lib/profiles/options";
import { profileName, randomName } from "@/app/spiele/_lib/profiles/names";
import {
  mergeProgress,
  type ProgressValue,
} from "@/app/spiele/_lib/profiles/progress-merge";
import { rejoinLeague } from "@/server/games/leagues";
import { playerCard } from "@/server/games/player-card";
import { streakOf, streakWindowStart } from "@/server/games/streak";
import type { Prisma } from "~/generated/prisma/client";
import { berlinParts } from "@/lib/berlin-time";

function berlinDay(date: Date): string {
  const { year, month, day } = berlinParts(date);
  return `${year}-${month}-${day}`;
}

/** Fortschritt aller Spiele eines Kindes passt locker hinein. */
const MAX_PROGRESS_BYTES = 128 * 1024;

const instrumentsSchema = z
  .array(z.enum(PROFILE_INSTRUMENT_IDS))
  .min(1)
  .max(PROFILE_INSTRUMENT_IDS.length)
  .transform((list) => [...new Set(list)]);

const select = {
  id: true,
  nameAdjective: true,
  nameNoun: true,
  color: true,
  instruments: true,
  inRankings: true,
  createdAt: true,
} as const;

type Row = {
  id: string;
  nameAdjective: string;
  nameNoun: string;
  color: string;
  instruments: string[];
  inRankings: boolean;
  createdAt: Date;
};

function present(row: Row) {
  return {
    id: row.id,
    name: profileName(row.nameAdjective, row.nameNoun),
    color: row.color,
    instruments: row.instruments,
    inRankings: row.inRankings,
  };
}

export const gameProfilesRouter = createTRPCRouter({
  list: protectedProcedure.query(async ({ ctx }) => {
    const rows = await ctx.db.gameProfile.findMany({
      where: { userId: ctx.session.user.id },
      orderBy: { createdAt: "asc" },
      select,
    });
    return rows.map(present);
  }),

  create: protectedProcedure
    .input(
      z.object({
        instruments: instrumentsSchema,
        color: z.enum(PROFILE_COLOR_IDS),
        inRankings: z.boolean().default(true),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const userId = ctx.session.user.id;
      const count = await ctx.db.gameProfile.count({ where: { userId } });
      if (count >= MAX_PROFILES) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: `Mehr als ${MAX_PROFILES} Profile gehen nicht.`,
        });
      }
      const name = randomName();
      const row = await ctx.db.gameProfile.create({
        data: {
          userId,
          nameAdjective: name.adjective,
          nameNoun: name.noun,
          color: input.color,
          instruments: input.instruments,
          inRankings: input.inRankings,
        },
        select,
      });
      return present(row);
    }),

  update: protectedProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        instruments: instrumentsSchema.optional(),
        color: z.enum(PROFILE_COLOR_IDS).optional(),
        inRankings: z.boolean().optional(),
        rerollName: z.boolean().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const current = await ctx.db.gameProfile.findFirst({
        where: { id: input.id, userId: ctx.session.user.id },
        select,
      });
      if (!current) throw new TRPCError({ code: "NOT_FOUND" });
      const name = input.rerollName
        ? randomName(Math.random, {
            adjective: current.nameAdjective,
            noun: current.nameNoun,
          })
        : null;
      const row = await ctx.db.gameProfile.update({
        where: { id: current.id },
        data: {
          instruments: input.instruments,
          color: input.color,
          inRankings: input.inRankings,
          ...(name && { nameAdjective: name.adjective, nameNoun: name.noun }),
        },
        select,
      });
      if (row.inRankings && !current.inRankings)
        await rejoinLeague(ctx.db, row.id);
      return present(row);
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const userId = ctx.session.user.id;
      // Ergebnisse zuerst: Mit dem Profil verlören sie nur die Zuordnung.
      const [, { count }] = await ctx.db.$transaction([
        ctx.db.gameResult.deleteMany({
          where: { profileId: input.id, userId },
        }),
        ctx.db.gameProfile.deleteMany({ where: { id: input.id, userId } }),
      ]);
      if (count === 0) throw new TRPCError({ code: "NOT_FOUND" });
      return { deleted: true };
    }),

  /** XP heute und Tage in Folge, wie der Server sie zählt: gleich auf jedem Gerät. */
  summary: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const rows = await ctx.db.gameResult.findMany({
        where: {
          userId: ctx.session.user.id,
          profileId: input.id,
          createdAt: { gte: streakWindowStart(new Date()) },
        },
        select: { createdAt: true, xp: true },
      });
      const now = new Date();
      const today = berlinDay(now);
      const xpToday = rows
        .filter((r) => berlinDay(r.createdAt) === today)
        .reduce((sum, r) => sum + r.xp, 0);
      const streak = streakOf(
        rows.map((r) => r.createdAt),
        now,
      );
      return { xpToday, streak };
    }),

  /** Öffentliche Karte hinter einem Eintrag in Liga oder Bestenliste, nur für Angemeldete. */
  card: protectedProcedure
    .input(
      z.object({ source: z.enum(["league", "board"]), key: z.string().uuid() }),
    )
    .query(async ({ ctx, input }) => {
      const card = await playerCard(
        ctx.db,
        ctx.session.user.id,
        input.source,
        input.key,
      );
      if (!card) throw new TRPCError({ code: "NOT_FOUND" });
      return card;
    }),

  /** Gleicht in beide Richtungen ab: Der Server führt zusammen und schickt das Ergebnis zurück. */
  syncProgress: protectedProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        progress: z.record(z.string().max(80), z.unknown()),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      if (JSON.stringify(input.progress).length > MAX_PROGRESS_BYTES) {
        throw new TRPCError({ code: "PAYLOAD_TOO_LARGE" });
      }
      return ctx.db.$transaction(async (tx) => {
        const current = await tx.gameProfile.findFirst({
          where: { id: input.id, userId: ctx.session.user.id },
          select: { progress: true },
        });
        if (!current) throw new TRPCError({ code: "NOT_FOUND" });
        const merged = mergeProgress(
          current.progress as ProgressValue,
          input.progress as ProgressValue,
        );
        await tx.gameProfile.update({
          where: { id: input.id },
          data: { progress: merged as Prisma.InputJsonValue },
        });
        return { progress: merged as Record<string, unknown> };
      });
    }),
});
