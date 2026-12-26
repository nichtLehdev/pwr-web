"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/app/_components/ui/button";
import { Input } from "@/app/_components/ui/input";
import { api } from "@/trpc/react";
import { GameDock } from "../../../_components/game-shell-context";
import { useProfiles } from "../../../_components/profiles";
import { Toni } from "../../../_components/toni";
import { CODE_LENGTH, normalizeCode } from "../../../_lib/choir-challenge";
import { ChallengeCard } from "./challenge-card";
import { CreateForm } from "./create-form";

const HEADING = "text-ink dark:text-night-text text-2xl font-extrabold";

function CodeForm({ onCode }: { onCode: (code: string) => void }) {
  const [text, setText] = useState("");
  const code = normalizeCode(text);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (code.length === CODE_LENGTH) onCode(code);
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-2">
      <label
        htmlFor="chor-code"
        className="text-ink dark:text-night-text font-bold"
      >
        Code von eurem Chor
      </label>
      <div className="flex gap-2">
        <Input
          id="chor-code"
          value={text}
          maxLength={12}
          autoComplete="off"
          autoCapitalize="characters"
          autoCorrect="off"
          spellCheck={false}
          onChange={(event) => setText(event.target.value)}
          className="min-h-12 flex-1 text-lg font-bold tracking-wider uppercase"
        />
        <Button
          type="submit"
          size="lg"
          className="spiel-action"
          disabled={code.length !== CODE_LENGTH}
        >
          Weiter
        </Button>
      </div>
    </form>
  );
}

export function ChoirPage() {
  const { status, active } = useProfiles();
  const router = useRouter();
  const code = normalizeCode(useSearchParams().get("code") ?? "");
  const [creating, setCreating] = useState(false);
  const utils = api.useUtils();

  const profileId = active?.id ?? null;
  const signedIn = status !== "loading" && status !== "anon";
  const list = api.gameChoir.list.useQuery(
    { profileId },
    { enabled: signedIn, refetchOnWindowFocus: true },
  );
  const invited = api.gameChoir.byCode.useQuery(
    { code, profileId },
    { enabled: signedIn && code.length === CODE_LENGTH },
  );

  if (status === "loading") {
    return (
      <p className="text-dark dark:text-night-muted py-16 text-center text-sm">
        Lädt …
      </p>
    );
  }

  if (status === "anon") {
    const back = `/spiele/chor${code ? `?code=${code}` : ""}`;
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center gap-4 pt-6 text-center">
        <Toni mood="idle" className="h-24 w-24" />
        <p className={HEADING}>Chor-Challenges gibt es mit Anmeldung</p>
        <p className="text-dark dark:text-night-muted">
          Dann sammelt ihr zusammen XP oder übt die Choräle für den nächsten
          Sonntag.
        </p>
        <GameDock>
          <Link
            href={`/login?callbackUrl=${encodeURIComponent(back)}`}
            className="spiele-hub-action flex min-h-14 w-full items-center justify-center text-lg font-extrabold"
          >
            Anmelden
          </Link>
        </GameDock>
      </div>
    );
  }

  if (creating) {
    return (
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">
        <h2 className={HEADING}>Challenge anlegen</h2>
        <CreateForm
          onCancel={() => setCreating(false)}
          onCreated={() => {
            void utils.gameChoir.invalidate();
            setCreating(false);
          }}
        />
      </div>
    );
  }

  const invitation = invited.data;
  const others = (list.data ?? []).filter((c) => c.id !== invitation?.id);

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 pb-4">
      {code !== "" &&
        (invitation ? (
          <ChallengeCard challenge={invitation} profileId={profileId} />
        ) : (
          !invited.isLoading && (
            <p
              role="alert"
              className="text-ink dark:text-night-text text-center font-bold"
            >
              {invited.isError
                ? "Das ließ sich gerade nicht laden."
                : "Diesen Code gibt es nicht. Schau noch einmal nach."}
            </p>
          )
        ))}

      {list.isError && (
        <p role="alert" className="text-center font-bold">
          Deine Challenges lassen sich gerade nicht laden.
        </p>
      )}
      {others.map((challenge) => (
        <ChallengeCard
          key={challenge.id}
          challenge={challenge}
          profileId={profileId}
        />
      ))}

      <CodeForm onCode={(next) => router.push(`/spiele/chor?code=${next}`)} />

      <div className="flex flex-col gap-2">
        <h2 className={HEADING}>Für deinen Chor</h2>
        <p className="text-dark dark:text-night-muted">
          Leg eine Challenge an und gib den Code in der Probe weiter. Ihr übt
          bestimmte Choräle oder sammelt zusammen XP.
        </p>
        <Button
          type="button"
          variant="outline"
          size="lg"
          onClick={() => setCreating(true)}
        >
          Challenge anlegen
        </Button>
      </div>
    </div>
  );
}
