"use client";

import Link from "next/link";
import { formatBerlin } from "@/lib/berlin-time";
import { api } from "@/trpc/react";
import {
  challengePercent,
  lastDay,
  type ChallengeView,
} from "../_lib/choir-challenge";
import { useProfiles } from "./profiles";

export function challengeSummary(challenge: ChallengeView): string {
  if (challenge.goalXp !== null) {
    return `${challenge.xp.toLocaleString("de-DE")} von ${challenge.goalXp.toLocaleString("de-DE")} XP`;
  }
  const count = challenge.chorales.length;
  return `${count} ${count === 1 ? "Choral" : "Choräle"} üben`;
}

export function challengeEndLabel(challenge: ChallengeView): string {
  const day = formatBerlin(lastDay(new Date(challenge.endsAt)), "tagMonat");
  return challenge.over ? `Beendet am ${day}` : `Bis Sonntag, ${day}`;
}

export function ChallengeProgress({ challenge }: { challenge: ChallengeView }) {
  const percent = challengePercent(challenge);
  return (
    <span
      className="bg-rule dark:bg-night-rule block h-3 overflow-hidden rounded-full"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      aria-label={`${challenge.name}: ${percent} Prozent geschafft`}
    >
      <span
        className="bg-primary-ink dark:bg-primary block h-full rounded-full"
        style={{ width: `${percent}%` }}
      />
    </span>
  );
}

/** Auf der Übersicht: laufende Challenges, sonst ein Hinweis, dass es sie gibt. */
export function ChoirCard() {
  const { active, status } = useProfiles();
  const list = api.gameChoir.list.useQuery(
    { profileId: active?.id ?? null },
    {
      enabled: status !== "loading" && status !== "anon",
      refetchOnWindowFocus: true,
    },
  );
  if (status === "loading") return null;
  const running = (list.data ?? []).filter((c) => !c.over);
  return (
    <section aria-labelledby="chor-titel" className="mb-8 flex flex-col gap-3">
      <h2
        id="chor-titel"
        className="condensed text-ink dark:text-night-text text-[1.75rem] leading-none font-extrabold"
      >
        Chor-Challenge
      </h2>
      {running.length === 0 ? (
        <p className="text-ink dark:text-night-text">
          Sammelt mit eurem Chor zusammen XP oder übt die Choräle für den
          nächsten Sonntag.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {running.map((challenge) => (
            <li key={challenge.id}>
              <Link
                href="/spiele/chor"
                className="spiel-tile flex flex-col gap-2 p-3"
              >
                <span className="leading-snug font-bold break-words">
                  {challenge.name}
                </span>
                <ChallengeProgress challenge={challenge} />
                <span className="text-dark dark:text-night-muted text-sm font-semibold">
                  {challengeSummary(challenge)} · {challengeEndLabel(challenge)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Link
        href="/spiele/chor"
        className="text-primary-ink dark:text-primary min-h-11 self-start py-3 font-bold"
      >
        {running.length === 0
          ? "Mitmachen oder anlegen"
          : "Alle Chor-Challenges"}
      </Link>
    </section>
  );
}
