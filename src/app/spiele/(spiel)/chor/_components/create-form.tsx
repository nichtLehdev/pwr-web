"use client";

import { useMemo, useState, type FormEvent } from "react";
import { Button } from "@/app/_components/ui/button";
import { Input } from "@/app/_components/ui/input";
import { formatBerlin } from "@/lib/berlin-time";
import { cn } from "@/lib/utils";
import { api } from "@/trpc/react";
import {
  challengeEnd,
  CHALLENGE_WEEKS,
  lastDay,
  MAX_CHORALES,
  NAME_MAX,
  XP_GOALS,
} from "../../../_lib/choir-challenge";
import { GAME_FOCUS_RING } from "../../../_lib/focus-ring";
import { CATALOGUE } from "../../choraele/_lib/catalogue";

const LABEL = "text-ink dark:text-night-text font-bold";
const HINT = "text-dark dark:text-night-muted text-sm";

function Choice({
  selected,
  disabled,
  onSelect,
  children,
}: {
  selected: boolean;
  disabled?: boolean;
  onSelect: () => void;
  children: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      disabled={disabled}
      onClick={onSelect}
      className={cn(
        "spiel-tile min-h-11 px-4 py-2 text-left font-bold disabled:opacity-50",
        GAME_FOCUS_RING,
        selected && "on-orange bg-primary text-ink",
      )}
    >
      {children}
    </button>
  );
}

const SONGS = [...CATALOGUE].sort(
  (a, b) =>
    (a.eg ?? Infinity) - (b.eg ?? Infinity) ||
    a.title.localeCompare(b.title, "de"),
);

export function CreateForm({
  onCreated,
  onCancel,
}: {
  onCreated: () => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState("");
  const [kind, setKind] = useState<"xp" | "chorales">("chorales");
  const [goal, setGoal] = useState<(typeof XP_GOALS)[number]>(1000);
  const [weeks, setWeeks] = useState<(typeof CHALLENGE_WEEKS)[number]>(1);
  const [chorales, setChorales] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [now] = useState(() => new Date());
  const create = api.gameChoir.create.useMutation({ onSuccess: onCreated });

  const found = useMemo(() => {
    const term = search.trim().toLocaleLowerCase("de");
    return SONGS.filter(
      (song) =>
        !term ||
        song.title.toLocaleLowerCase("de").includes(term) ||
        String(song.eg ?? "").startsWith(term.replace(/^eg\s*/, "")),
    );
  }, [search]);

  const ready =
    name.trim().length >= 2 && (kind === "xp" || chorales.length > 0);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!ready) return;
    create.mutate({
      name: name.trim(),
      weeks,
      goalXp: kind === "xp" ? goal : null,
      chorales: kind === "xp" ? [] : chorales,
    });
  };

  const toggle = (id: string) =>
    setChorales((list) =>
      list.includes(id) ? list.filter((x) => x !== id) : [...list, id],
    );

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
          Sehen alle, die den Code haben. Bitte keine Namen von Personen.
        </p>
      </div>

      <div
        role="group"
        aria-labelledby="chor-art"
        className="flex flex-col gap-2"
      >
        <h3 id="chor-art" className={LABEL}>
          Was macht ihr?
        </h3>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <Choice
            selected={kind === "chorales"}
            onSelect={() => setKind("chorales")}
          >
            Choräle üben
          </Choice>
          <Choice selected={kind === "xp"} onSelect={() => setKind("xp")}>
            Zusammen XP sammeln
          </Choice>
        </div>
      </div>

      {kind === "xp" ? (
        <div
          role="group"
          aria-labelledby="chor-ziel"
          className="flex flex-col gap-2"
        >
          <h3 id="chor-ziel" className={LABEL}>
            Ziel für alle zusammen
          </h3>
          <div className="flex flex-wrap gap-2">
            {XP_GOALS.map((value) => (
              <Choice
                key={value}
                selected={goal === value}
                onSelect={() => setGoal(value)}
              >
                {`${value.toLocaleString("de-DE")} XP`}
              </Choice>
            ))}
          </div>
          <p className={HINT}>
            Eine Runde bringt meist 5 bis 20 XP. Es zählen alle Spiele.
          </p>
        </div>
      ) : (
        <div
          role="group"
          aria-labelledby="chor-lieder"
          className="flex flex-col gap-2"
        >
          <h3 id="chor-lieder" className={LABEL}>
            Choräle ({chorales.length} von {MAX_CHORALES})
          </h3>
          <Input
            type="search"
            aria-label="Choral suchen"
            placeholder="Name oder EG-Nummer"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") event.preventDefault();
            }}
            className="min-h-12 text-base"
          />
          <div className="flex max-h-80 flex-col gap-2 overflow-y-auto p-1">
            {found.map((song) => (
              <Choice
                key={song.id}
                selected={chorales.includes(song.id)}
                disabled={
                  chorales.length >= MAX_CHORALES && !chorales.includes(song.id)
                }
                onSelect={() => toggle(song.id)}
              >
                {song.eg === null
                  ? song.title
                  : `${song.title} · EG ${song.eg}`}
              </Choice>
            ))}
            {found.length === 0 && (
              <p className={HINT}>Diesen Choral gibt es im Spiel noch nicht.</p>
            )}
          </div>
        </div>
      )}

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
          Anlegen
        </Button>
      </div>
    </form>
  );
}
