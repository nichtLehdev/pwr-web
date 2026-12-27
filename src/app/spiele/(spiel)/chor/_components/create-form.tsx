"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/app/_components/ui/button";
import { Input } from "@/app/_components/ui/input";
import { formatBerlin } from "@/lib/berlin-time";
import { cn } from "@/lib/utils";
import { api } from "@/trpc/react";
import {
  challengeEnd,
  CHALLENGE_WEEKS,
  lastDay,
  NAME_MAX,
} from "../../../_lib/choir-challenge";
import { GAME_FOCUS_RING } from "../../../_lib/focus-ring";

const LABEL = "text-ink dark:text-night-text font-bold";
const HINT = "text-dark dark:text-night-muted text-sm";

function Choice({
  selected,
  onSelect,
  children,
}: {
  selected: boolean;
  onSelect: () => void;
  children: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className={cn(
        "spiel-tile min-h-11 px-4 py-2 text-left font-bold",
        GAME_FOCUS_RING,
        selected && "on-orange bg-primary text-ink",
      )}
    >
      {children}
    </button>
  );
}

export function CreateForm({
  onCreated,
  onCancel,
}: {
  onCreated: () => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState("");
  const [weeks, setWeeks] = useState<(typeof CHALLENGE_WEEKS)[number]>(1);
  const [now] = useState(() => new Date());
  const create = api.gameChoir.create.useMutation({ onSuccess: onCreated });

  const ready = name.trim().length >= 2;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!ready) return;
    create.mutate({ name: name.trim(), weeks });
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-6 pb-4">
      <div className="flex flex-col gap-2">
        <label htmlFor="chor-name" className={LABEL}>
          Name
        </label>
        <Input
          id="chor-name"
          value={name}
          maxLength={NAME_MAX}
          autoComplete="off"
          aria-describedby="chor-name-hinweis"
          placeholder="Posaunenchor Musterstadt"
          onChange={(event) => setName(event.target.value)}
          className="min-h-12 text-base"
        />
        <p id="chor-name-hinweis" className={HINT}>
          Den Namen sehen alle, die den Code haben. Schreib deshalb bitte keine
          Personennamen hinein.
        </p>
      </div>

      <div
        role="group"
        aria-labelledby="chor-dauer"
        className="flex flex-col gap-2"
      >
        <h3 id="chor-dauer" className={LABEL}>
          Läuft bis
        </h3>
        <div className="flex flex-wrap gap-2">
          {CHALLENGE_WEEKS.map((value) => (
            <Choice
              key={value}
              selected={weeks === value}
              onSelect={() => setWeeks(value)}
            >
              {`Sonntag, ${formatBerlin(lastDay(challengeEnd(now, value)), "tagMonat")}`}
            </Choice>
          ))}
        </div>
        <p className={HINT}>Ab jetzt zählen die XP aus allen Spielen.</p>
      </div>

      {create.error && (
        <p
          role="alert"
          className="text-sm font-bold text-red-700 dark:text-red-400"
        >
          {create.error.data?.code === "BAD_REQUEST" &&
          !create.error.data.zodError
            ? create.error.message
            : "Das hat nicht geklappt. Versuch es gleich noch einmal."}
        </p>
      )}
      <div className="grid grid-cols-2 gap-2">
        <Button type="button" variant="outline" size="lg" onClick={onCancel}>
          Abbrechen
        </Button>
        <Button
          type="submit"
          size="lg"
          className="spiel-action"
          disabled={!ready || create.isPending}
        >
          Starten
        </Button>
      </div>
    </form>
  );
}
