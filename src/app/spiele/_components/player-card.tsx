"use client";

import { useCallback, useState, type ReactNode } from "react";
import { EyeOff, Flame, Trophy } from "lucide-react";
import { PERMISSIONS } from "@/lib/permissions";
import { usePermissions } from "@/lib/use-permissions";
import { cn } from "@/lib/utils";
import { api } from "@/trpc/react";
import { useToast } from "@/app/_components/ui/toast";
import { scoreUnit, variantLabel } from "../_lib/board-labels";
import { GAME_FOCUS_RING } from "../_lib/focus-ring";
import { GAMES } from "../_lib/games";
import { tierName } from "../_lib/leagues";
import { BottomSheet } from "./bottom-sheet";
import { ProfileAvatar, useProfiles } from "./profiles";

type Source = "league" | "board";
type Player = { key: string; name: string; color: string; isMe: boolean };

/** Eine Karte je Liste: `open` bekommt die Zeile, `sheet` steht hinter der Liste. */
export function usePlayerCard(source: Source): {
  open: ((player: Player) => void) | null;
  sheet: ReactNode;
} {
  const { userId } = useProfiles();
  const [player, setPlayer] = useState<Player | null>(null);
  const close = useCallback(() => setPlayer(null), []);
  return {
    // Ohne Anmeldung bleibt es bei der Liste.
    open: userId ? setPlayer : null,
    sheet: player && (
      <PlayerCard source={source} player={player} onClose={close} />
    ),
  };
}

/** Avatar und Name in einer Rangliste, antippbar, sobald es eine Karte gibt. */
export function PlayerName({
  player,
  onOpen,
}: {
  player: Player;
  onOpen: ((player: Player) => void) | null;
}) {
  const content = (
    <>
      <ProfileAvatar profile={player} className="h-9 w-9 shrink-0" />
      <span className="min-w-0 flex-1 truncate font-bold">
        {player.name}
        {player.isMe && <span className="sr-only"> (du)</span>}
      </span>
    </>
  );
  const layout = "flex min-w-0 flex-1 items-center gap-3 text-left";
  if (!onOpen) return <span className={layout}>{content}</span>;
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      onClick={() => onOpen(player)}
      className={cn(
        layout,
        "min-h-11 underline-offset-4 hover:underline",
        GAME_FOCUS_RING,
      )}
    >
      {content}
    </button>
  );
}

/** Nur für die Moderation; zurückholen geht im Dashboard. */
function HideEntry({
  source,
  entryKey,
  onHidden,
}: {
  source: Source;
  entryKey: string;
  onHidden: () => void;
}) {
  const { hasPermission } = usePermissions();
  const toast = useToast();
  const utils = api.useUtils();
  const hide = api.gameModeration.setHidden.useMutation({
    onSuccess: async () => {
      await Promise.all([
        utils.gameLeagues.standing.invalidate(),
        utils.gameEndless.board.invalidate(),
        utils.gameModeration.list.invalidate(),
      ]);
      toast.success("Ausgeblendet. Zurückholen geht im Dashboard.");
      onHidden();
    },
    onError: (error) => toast.error("Fehler: " + error.message),
  });
  if (!hasPermission(PERMISSIONS.USERS_MANAGE)) return null;
  return (
    <button
      type="button"
      disabled={hide.isPending}
      onClick={() => hide.mutate({ source, key: entryKey, hidden: true })}
      className={cn(
        "text-dark dark:text-night-muted inline-flex min-h-11 items-center gap-2 self-start text-sm font-bold disabled:opacity-50",
        GAME_FOCUS_RING,
      )}
    >
      <EyeOff className="h-4 w-4" aria-hidden />
      {source === "league"
        ? "Diese Woche aus der Liga ausblenden"
        : "Aus dieser Bestenliste ausblenden"}
    </button>
  );
}

function PlayerCard({
  source,
  player,
  onClose,
}: {
  source: Source;
  player: Player;
  onClose: () => void;
}) {
  const card = api.gameProfiles.card.useQuery(
    { source, key: player.key },
    { staleTime: 60_000, retry: false },
  );
  const games = GAMES.map((game) => ({
    game,
    bests: card.data?.bests.filter((b) => b.game === game.slug) ?? [],
  })).filter(({ bests }) => bests.length > 0);
  return (
    <BottomSheet
      eyebrow={player.isMe ? "Deine Spielkarte" : "Spielkarte"}
      title={player.name}
      onClose={onClose}
    >
      <div className="text-ink dark:text-night-text flex items-center gap-5">
        <ProfileAvatar profile={player} className="h-24 w-24 shrink-0" />
        {card.data && (
          <ul className="flex flex-col gap-2 text-lg font-extrabold">
            <li className="flex items-center gap-2">
              <Trophy
                className="text-primary-ink dark:text-primary h-5 w-5 shrink-0"
                aria-hidden
              />
              {tierName(card.data.tier)}-Liga
            </li>
            {card.data.streak > 0 && (
              <li className="flex items-center gap-2">
                <Flame
                  className="text-primary-ink dark:text-primary h-5 w-5 shrink-0"
                  aria-hidden
                />
                {card.data.streak === 1 ? "1 Tag" : `${card.data.streak} Tage`}{" "}
                in Folge
              </li>
            )}
          </ul>
        )}
      </div>
      {card.isPending ? (
        <p
          role="status"
          className="text-dark dark:text-night-muted py-4 text-center text-sm"
        >
          Lädt …
        </p>
      ) : card.isError ? (
        <p
          role="status"
          className="text-ink dark:text-night-text py-4 text-center font-bold"
        >
          Die Karte lässt sich gerade nicht laden.
        </p>
      ) : games.length === 0 ? (
        <p className="text-dark dark:text-night-muted">
          Noch keine Bestwerte in den Bestenlisten.
        </p>
      ) : (
        games.map(({ game, bests }) => (
          <section key={game.slug} aria-label={game.title}>
            <h3 className="text-ink dark:text-night-text font-extrabold">
              {game.title}
            </h3>
            <ul>
              {bests.map((best) => (
                <li
                  key={best.variant}
                  className="border-rule dark:border-night-rule text-ink dark:text-night-text flex items-baseline justify-between gap-3 border-b py-2"
                >
                  <span className="min-w-0">
                    {variantLabel(best.game, best.variant)}
                  </span>
                  <span className="shrink-0 font-extrabold tabular-nums">
                    {best.score}{" "}
                    <span className="text-xs font-bold">
                      {scoreUnit(best.game)}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
      <HideEntry source={source} entryKey={player.key} onHidden={onClose} />
    </BottomSheet>
  );
}
