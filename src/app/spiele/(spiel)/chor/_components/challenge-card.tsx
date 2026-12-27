"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Share2, Trophy } from "lucide-react";
import { Button } from "@/app/_components/ui/button";
import { cn } from "@/lib/utils";
import { api } from "@/trpc/react";
import { challengeEndLabel } from "../../../_components/choir-card";
import { PlayerName } from "../../../_components/player-card";
import { useProfiles } from "../../../_components/profiles";
import {
  displayCode,
  shortTable,
  type ChallengePlayer,
  type ChallengeView,
} from "../../../_lib/choir-challenge";

/** So viele Plätze stehen da, bevor man alle aufklappt. */
const TOP = 10;
const MUTED = "text-dark dark:text-night-muted text-sm";

function ShareCode({ challenge }: { challenge: ChallengeView }) {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const url = `${window.location.origin}/spiele/chor?code=${challenge.code}`;
    const text = `Wir üben um die Wette: „${challenge.name}“. Mach mit! Der Code ist ${displayCode(challenge.code)}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: "Chor-Wettbewerb", text, url });
        return;
      }
      await navigator.clipboard.writeText(`${text}\n${url}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // Abgebrochen oder nicht erlaubt: Der Code steht daneben zum Abschreiben.
    }
  };
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p className="font-bold">
        Code{" "}
        <span className="ml-1 text-2xl font-extrabold tracking-wider tabular-nums">
          {displayCode(challenge.code)}
        </span>
      </p>
      <Button
        type="button"
        variant="outline"
        className="min-h-11 gap-2"
        onClick={() => void share()}
      >
        {copied ? (
          <Check className="h-5 w-5" aria-hidden />
        ) : (
          <Share2 className="h-5 w-5" aria-hidden />
        )}
        <span aria-live="polite">{copied ? "Kopiert" : "Teilen"}</span>
      </Button>
    </div>
  );
}

function XpTable({ table, over }: { table: ChallengePlayer[]; over: boolean }) {
  const [all, setAll] = useState(false);
  const short = shortTable(table, TOP);
  const total = table.reduce((sum, player) => sum + player.xp, 0);
  return (
    <div className="flex flex-col gap-2">
      <ol className="flex flex-col">
        {(all ? table : short).map((player) => (
          <li
            key={player.key}
            className={cn(
              "flex items-center gap-3 px-3 py-2",
              player.isMe &&
                "on-orange bg-primary text-ink rounded-[var(--spiel-corner,1rem)]",
            )}
          >
            <span className="w-6 text-right font-extrabold tabular-nums">
              {player.place}
            </span>
            <PlayerName player={player} onOpen={null} />
            {over && player.place === 1 && player.xp > 0 && (
              <Trophy className="h-5 w-5 shrink-0" aria-label="gewonnen" />
            )}
            <span className="shrink-0 text-right font-extrabold tabular-nums">
              {player.xp.toLocaleString("de-DE")} XP
            </span>
          </li>
        ))}
      </ol>
      {short.length < table.length && (
        <button
          type="button"
          aria-expanded={all}
          className={`${MUTED} min-h-11 self-start font-bold underline`}
          onClick={() => setAll((open) => !open)}
        >
          {all ? "Weniger zeigen" : `Alle ${table.length} zeigen`}
        </button>
      )}
      {table.length > 1 && (
        <p className={MUTED}>
          Alle zusammen: {total.toLocaleString("de-DE")} XP
        </p>
      )}
    </div>
  );
}

export function ChallengeCard({
  challenge,
  profileId,
}: {
  challenge: ChallengeView;
  profileId: string | null;
}) {
  const utils = api.useUtils();
  const refresh = { onSuccess: () => utils.gameChoir.invalidate() };
  const join = api.gameChoir.join.useMutation(refresh);
  const leave = api.gameChoir.leave.useMutation(refresh);
  const remove = api.gameChoir.remove.useMutation(refresh);
  const [asking, setAsking] = useState<"leave" | "remove" | null>(null);
  const { active } = useProfiles();
  const hidden = active?.inRankings === false;
  const error = join.error ?? leave.error ?? remove.error;

  return (
    <article className="border-rule dark:border-night-rule text-ink dark:text-night-text flex flex-col gap-4 rounded-[var(--spiel-corner,1rem)] border-2 p-4">
      <div>
        <h3 className="text-xl font-extrabold break-words">{challenge.name}</h3>
        <p className={MUTED}>
          {challengeEndLabel(challenge)} ·{" "}
          {challenge.members === 0
            ? "Noch ist niemand dabei"
            : challenge.members === 1
              ? "1 ist dabei"
              : `${challenge.members} sind dabei`}
        </p>
      </div>

      {challenge.table && (
        <XpTable table={challenge.table} over={challenge.over} />
      )}
      {challenge.joined && hidden && (
        <p className={MUTED}>
          Dein Profil ist ausgeblendet, deshalb stehst du nicht in der Tabelle.
          Du hast {challenge.myXp.toLocaleString("de-DE")} XP.
        </p>
      )}

      {!challenge.over && (
        <>
          {challenge.joined ? (
            <Link
              href="/spiele"
              className="spiele-hub-action flex min-h-12 items-center justify-center text-lg font-extrabold"
            >
              Spiel aussuchen
            </Link>
          ) : profileId ? (
            <div className="flex flex-col gap-2">
              <Button
                type="button"
                size="lg"
                className="spiel-action"
                disabled={join.isPending}
                onClick={() => join.mutate({ code: challenge.code, profileId })}
              >
                Mitmachen
              </Button>
              <p className={MUTED}>
                {hidden
                  ? "Dein Profil ist ausgeblendet. Du kannst mitmachen, stehst aber nicht in der Tabelle."
                  : "Die anderen sehen deinen Spielnamen, deine Farbe und wie viele XP du seit dem Start gesammelt hast."}
              </p>
            </div>
          ) : (
            <Link
              href="/spiele/profile"
              className="text-primary-ink dark:text-primary inline-flex min-h-11 items-center font-bold"
            >
              Zum Mitmachen erst ein Profil wählen
            </Link>
          )}
          <ShareCode challenge={challenge} />
        </>
      )}

      {error && (
        <p
          role="alert"
          className="text-sm font-bold text-red-700 dark:text-red-400"
        >
          {error.data?.code === "BAD_REQUEST"
            ? error.message
            : "Das hat nicht geklappt. Versuch es gleich noch einmal."}
        </p>
      )}

      {asking ? (
        <div className="flex flex-col gap-2">
          <p className="font-bold">
            {asking === "remove"
              ? "Wirklich löschen? Dann ist der Wettbewerb für alle weg."
              : "Wirklich aussteigen? Dann stehst du nicht mehr in der Tabelle."}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              className="min-h-11"
              onClick={() => setAsking(null)}
            >
              Abbrechen
            </Button>
            <Button
              type="button"
              variant="danger"
              className="min-h-11"
              disabled={leave.isPending || remove.isPending}
              onClick={() => {
                if (asking === "remove") remove.mutate({ id: challenge.id });
                else if (profileId)
                  leave.mutate({ id: challenge.id, profileId });
                setAsking(null);
              }}
            >
              {asking === "remove" ? "Löschen" : "Aussteigen"}
            </Button>
          </div>
        </div>
      ) : (
        (challenge.joined || challenge.isOwner) && (
          <div className="flex flex-wrap gap-x-5">
            {challenge.joined && (
              <button
                type="button"
                className={`${MUTED} min-h-11 font-bold underline`}
                onClick={() => setAsking("leave")}
              >
                Aussteigen
              </button>
            )}
            {challenge.isOwner && (
              <button
                type="button"
                className={`${MUTED} min-h-11 font-bold underline`}
                onClick={() => setAsking("remove")}
              >
                Wettbewerb löschen
              </button>
            )}
          </div>
        )
      )}
    </article>
  );
}
