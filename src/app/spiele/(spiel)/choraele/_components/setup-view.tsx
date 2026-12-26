"use client";

import { useId, type ReactNode } from "react";
import { BookOpen, Medal } from "lucide-react";
import { Button } from "@/app/_components/ui/button";
import { cn } from "@/lib/utils";
import { SoundToggle } from "../../../_components/game-kit";
import { GAME_FOCUS_RING } from "../../../_lib/focus-ring";
import { EXTRA_COUNT, HYMNAL_COUNT } from "../_lib/catalogue";
import { recordKey, type Records } from "../_lib/records";
import { LIVES, TYPING_ROUND } from "../_lib/round";
import type { GameSettings } from "../_lib/types";

type Props = {
  settings: GameSettings;
  records: Records;
  onChange: (settings: GameSettings) => void;
  onStart: () => void;
  onOpenBoard: () => void;
  starting: boolean;
};

function ChoiceCard({
  title,
  hint,
  selected,
  onSelect,
}: {
  title: string;
  hint: string;
  selected: boolean;
  onSelect: () => void;
}) {
  const hintId = useId();
  return (
    <button
      type="button"
      aria-label={title}
      aria-describedby={hintId}
      aria-pressed={selected}
      onClick={onSelect}
      className={cn(
        "flex min-h-11 flex-col items-center justify-center gap-1 border p-3 text-center transition-colors motion-safe:active:scale-[0.99]",
        GAME_FOCUS_RING,
        selected
          ? "on-orange border-primary bg-primary text-ink"
          : "border-rule text-ink dark:border-night-rule dark:text-night-text",
      )}
    >
      <span className="font-bold">{title}</span>
      <span
        id={hintId}
        className={cn(
          "text-xs md:text-sm",
          selected ? "text-ink" : "text-dark dark:text-night-muted",
        )}
      >
        {hint}
      </span>
    </button>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  const id = useId();
  return (
    <div role="group" aria-labelledby={id} className="flex flex-col gap-2">
      <h3
        id={id}
        className="spiel-section-label text-ink dark:text-night-text font-bold"
      >
        {title}
      </h3>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:gap-3">
        {children}
      </div>
    </div>
  );
}

type GroupProps = Pick<Props, "settings" | "onChange">;

export function MelodyGroup({ settings, onChange }: GroupProps) {
  return (
    <Group title="Melodie">
      <ChoiceCard
        title="Noten sehen"
        hint="Du liest die ersten Takte"
        selected={!settings.byEar}
        onSelect={() => onChange({ ...settings, byEar: false })}
      />
      <ChoiceCard
        title="Nach Gehör"
        hint="Du hörst die ersten Takte, ohne Noten"
        selected={settings.byEar}
        onSelect={() => onChange({ ...settings, byEar: true })}
      />
    </Group>
  );
}

export function ClefGroup({ settings, onChange }: GroupProps) {
  return (
    <Group title="Schlüssel">
      <ChoiceCard
        title="Violinschlüssel"
        hint="Melodie wie im Choralbuch"
        selected={settings.clef === "treble"}
        onSelect={() => onChange({ ...settings, clef: "treble" })}
      />
      <ChoiceCard
        title="Bassschlüssel"
        hint="Melodie eine Oktave tiefer"
        selected={settings.clef === "bass"}
        onSelect={() => onChange({ ...settings, clef: "bass" })}
      />
    </Group>
  );
}

export function SetupView({
  settings,
  records,
  onChange,
  onStart,
  onOpenBoard,
  starting,
}: Props) {
  const record = records[recordKey(settings)];
  return (
    <>
      <div className="relative text-center">
        <div className="absolute top-0 right-0">
          <SoundToggle />
        </div>
        <BookOpen
          className="text-primary-ink dark:text-primary mx-auto h-10 w-10 stroke-[1.35] md:h-14 md:w-14"
          aria-hidden
        />
        <h2 className="text-ink dark:text-night-text mt-2 text-xl font-bold md:text-3xl">
          Choräle-Raten
        </h2>
        <p className="text-dark dark:text-night-muted mx-auto mt-2 max-w-xl text-sm md:text-base">
          Du siehst oder hörst die ersten Takte einer Melodie. Welcher Choral
          ist das? Je weniger Takte du brauchst, desto mehr Punkte bekommst du.
          Wer Name und EG-Nummer kennt, bekommt einen Bonus.
        </p>
      </div>

      <Group title="Spielart">
        <ChoiceCard
          title="Auswahl"
          hint={`${LIVES} Leben, und es werden immer mehr Antworten`}
          selected={settings.mode === "auswahl"}
          onSelect={() => onChange({ ...settings, mode: "auswahl" })}
        />
        <ChoiceCard
          title="Eintippen"
          hint={`${TYPING_ROUND} Choräle, Name oder EG-Nummer eingeben`}
          selected={settings.mode === "eintippen"}
          onSelect={() => onChange({ ...settings, mode: "eintippen" })}
        />
      </Group>

      <MelodyGroup settings={settings} onChange={onChange} />

      <Group title="Lieder">
        <ChoiceCard
          title="Gesangbuch"
          hint={`${HYMNAL_COUNT} Choräle aus dem EG`}
          selected={!settings.extras}
          onSelect={() => onChange({ ...settings, extras: false })}
        />
        <ChoiceCard
          title="Mit Weihnachtsliedern"
          hint={`Dazu ${EXTRA_COUNT} Lieder ohne EG-Nummer`}
          selected={settings.extras}
          onSelect={() => onChange({ ...settings, extras: true })}
        />
      </Group>

      <ClefGroup settings={settings} onChange={onChange} />

      {record !== undefined && (
        <p className="text-dark dark:text-night-muted text-center text-sm">
          Dein Rekord in dieser Spielart:{" "}
          <span className="text-ink dark:text-night-text font-bold">
            {record} Punkte
          </span>
        </p>
      )}

      <Button
        type="button"
        size="lg"
        className="spiel-action w-full"
        disabled={starting}
        onClick={onStart}
      >
        Los geht&apos;s!
      </Button>
      <Button
        type="button"
        variant="outline"
        size="lg"
        className="w-full gap-2"
        onClick={onOpenBoard}
      >
        <Medal className="h-5 w-5" aria-hidden />
        Bestenliste
      </Button>
    </>
  );
}
