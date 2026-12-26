import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { PERMISSIONS } from "@/lib/permissions";
import { moderationEntries, setEntryHidden } from "@/server/games/moderation";
import { logAudit } from "../helpers/audit";
import { permissionProcedure } from "../middleware/permissions";
import { createTRPCRouter } from "../trpc";

/** Einträge aus Ligen und Bestenlisten nehmen und wieder zeigen. */
export const gameModerationRouter = createTRPCRouter({
  list: permissionProcedure(PERMISSIONS.USERS_MANAGE).query(({ ctx }) =>
    moderationEntries(ctx.db),
  ),

  setHidden: permissionProcedure(PERMISSIONS.USERS_MANAGE)
    .input(
      z.object({
        source: z.enum(["league", "board"]),
        key: z.string().uuid(),
        hidden: z.boolean(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const found = await setEntryHidden(
        ctx.db,
        input.source,
        input.key,
        input.hidden,
      );
      if (!found) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Diesen Eintrag gibt es nicht mehr.",
        });
      }
      void logAudit(ctx.db, {
        actorId: ctx.session.user.id,
        actorEmail: ctx.session.user.email,
        action: input.hidden ? "game_entry.hide" : "game_entry.show",
        entityType: input.source === "league" ? "game_league" : "game_board",
        entityId: input.key,
      });
      return { hidden: input.hidden };
    }),
});
