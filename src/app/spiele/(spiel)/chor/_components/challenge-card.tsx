"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Share2 } from "lucide-react";
import { Button } from "@/app/_components/ui/button";
import { api } from "@/trpc/react";
import {
  ChallengeProgress,
  challengeEndLabel,
  challengeSummary,
} from "../../../_components/choir-card";
import {
  challengePercent,
  displayCode,
  type ChallengeView,
} from "../../../_lib/choir-challenge";
import { CATALOGUE } from "../../choraele/_lib/catalogue";

const titles = new Map(
  CATALOGUE.map((song) => [
    song.id,
    song.eg === null ? song.title : `${song.title} · EG ${song.eg}`,
  ]),
);
const MUTED = "text-dark dark:text-night-muted text-sm";

function ShareCode({ challenge }: { challenge: ChallengeView }) {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const url = `${window.location.origin}/spiele/chor?code=${challenge.code}`;
    const text = `Mach mit bei „${challenge.name}“! Code: ${displayCode(challenge.code)}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: "Chor-Challenge", text, url });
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
  const done = challengePercent(challenge) >= 100;
  const error = join.error ?? leave.error ?? remove.error;

  return (
    <article className="border-rule dark:border-night-rule text-ink dark:text-night-text flex flex-col gap-4 rounded-[var(--spiel-corner,1rem)] border-2 p-4">
      <div>
        <h3 className="text-xl font-extrabold break-words">{challenge.name}</h3>
        <p className={MUTED}>
          {challengeEndLabel(challenge)} ·{" "}
          {challenge.members === 0
            ? "Noch macht niemand mit"
            : challenge.members === 1
              ? "1 macht mit"
              : `${challenge.members} machen mit`}
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <p className="font-bold">
          {done && "Geschafft! "}
          {done && challenge.goalXp === null
            ? "Alle kennen eure Choräle."
            : challengeSummary(challenge)}
        </p>
        <ChallengeProgress challenge={challenge} />
        {challenge.goalXp !== null && challenge.joined && (
          <p className={MUTED}>
            Davon von dir: {challenge.myXp.toLocaleString("de-DE")} XP. Das
            siehst nur du.
          </p>
        )}
      </div>

      {challenge.chorales.length > 0 && (
        <ul className="flex flex-col gap-2">
          {challenge.chorales.map((choral) => (
            <li key={choral.id} className="flex items-start gap-2">
              <span className="mt-0.5 h-5 w-5 shrink-0">
                {choral.knownByMe && (
                  <Check
                    className="text-primary-ink dark:text-primary h-5 w-5 stroke-[3]"
                    aria-label="Von dir erkannt"
                  />
                )}
              </span>
              <span className="min-w-0 flex-1 font-semibold">
                {titles.get(choral.id) ?? "Unbekannter Choral"}
              </span>
              {challenge.members > 0 && (
                <span className="shrink-0 text-sm font-bold tabular-nums">
                  {choral.known} von {challenge.members}
                  <span className="sr-only"> haben ihn erkannt</span>
                </span>
              )}
            </li>
          ))}
        </ul>
      )}

      {!challenge.over && (
        <>
          {challenge.joined ? (
            <Link
              href={
                challenge.goalXp === null
                  ? `/spiele/chor/ueben?code=${challenge.code}`
                  : "/spiele"
              }
              className="spiele-hub-action flex min-h-12 items-center justify-center text-lg font-extrabold"
            >
              {challenge.goalXp === null ? "Jetzt üben" : "Spiel aussuchen"}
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
                Die anderen sehen nur, was alle zusammen geschafft haben, keine
                Namen und keine einzelnen Ergebnisse. In sehr kleinen Gruppen
                lässt sich das erraten.
              </p>
            </div>
          ) : (
            <Link
              href="/spiele/profile"
              className="text-primary-ink dark:text-primary inline-flex min-h-11 items-center font-bold"
            >
              Wähl ein Profil, um mitzumachen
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
              ? "Für alle löschen? Das lässt sich nicht rückgängig machen."
              : "Aussteigen? Dein Beitrag zählt dann nicht mehr mit."}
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
                Challenge löschen
              </button>
            )}
          </div>
        )
      )}
    </article>
  );
}
