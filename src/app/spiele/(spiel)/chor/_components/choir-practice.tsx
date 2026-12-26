"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Button } from "@/app/_components/ui/button";
import { api } from "@/trpc/react";
import { useProfiles } from "../../../_components/profiles";
import { CODE_LENGTH, normalizeCode } from "../../../_lib/choir-challenge";
import { ChoraleGame } from "../../choraele/_components/chorale-game";
import { CATALOGUE } from "../../choraele/_lib/catalogue";

const LINK =
  "text-primary-ink dark:text-primary inline-flex min-h-11 items-center font-bold";

function Note({ children }: { children: string }) {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center gap-2 text-center">
      <p className="text-ink dark:text-night-text text-xl font-extrabold">
        {children}
      </p>
      <Link href="/spiele/chor" className={LINK}>
        Zu den Chor-Challenges
      </Link>
    </div>
  );
}

/** Übungsrunde mit den Chorälen einer Challenge. */
export function ChoirPractice() {
  const code = normalizeCode(useSearchParams().get("code") ?? "");
  const { active, status } = useProfiles();
  const utils = api.useUtils();
  const query = api.gameChoir.byCode.useQuery(
    { code, profileId: active?.id ?? null },
    {
      enabled: code.length === CODE_LENGTH && Boolean(active),
      // Die Runde soll nicht neu anfangen, weil im Hintergrund nachgeladen wird.
      refetchOnWindowFocus: false,
    },
  );
  const save = api.gameChoir.practised.useMutation({
    retry: 2,
    onSuccess: () => utils.gameChoir.invalidate(),
  });

  const challenge = query.data;
  const ids = challenge?.chorales.map((c) => c.id).join(" ") ?? "";
  const songs = useMemo(
    () => CATALOGUE.filter((song) => ids.split(" ").includes(song.id)),
    [ids],
  );

  if (status === "loading" || (query.isLoading && active)) {
    return (
      <p className="text-dark dark:text-night-muted py-16 text-center text-sm">
        Lädt …
      </p>
    );
  }
  if (!active) return <Note>Üben geht mit Anmeldung und Profil</Note>;
  if (query.isError)
    return <Note>Die Challenge lässt sich gerade nicht laden</Note>;
  if (!challenge || songs.length === 0)
    return <Note>Diese Challenge gibt es nicht</Note>;
  if (!challenge.joined) return <Note>Mach zuerst bei der Challenge mit</Note>;
  if (challenge.over) return <Note>Diese Challenge ist schon vorbei</Note>;

  const submit = (chorales: string[]) =>
    save.mutate({ id: challenge.id, profileId: active.id, chorales });

  return (
    <ChoraleGame
      practice={{
        title: challenge.name,
        songs,
        onFinish: submit,
        result: (
          <div
            role="status"
            className="text-ink dark:text-night-text flex flex-col items-center gap-1 text-center font-bold"
          >
            {save.isPending && <p>Wird für euren Chor gespeichert …</p>}
            {save.isError && (
              <>
                <p>Das ließ sich gerade nicht speichern.</p>
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-11"
                  onClick={() => submit(save.variables.chorales)}
                >
                  Noch einmal versuchen
                </Button>
              </>
            )}
            {save.isSuccess && (
              <p>
                {save.data.counted
                  ? "Gespeichert für euren Chor."
                  : "Die Challenge ist vorbei, diese Runde zählt nicht mehr."}
              </p>
            )}
            <Link href="/spiele/chor" className={LINK}>
              Zur Challenge
            </Link>
          </div>
        ),
      }}
    />
  );
}
