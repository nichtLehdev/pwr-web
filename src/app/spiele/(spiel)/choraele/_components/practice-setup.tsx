"use client";

import { Button } from "@/app/_components/ui/button";
import { SoundToggle } from "../../../_components/game-kit";
import type { Chorale, GameSettings } from "../_lib/types";
import { ClefGroup, MelodyGroup } from "./setup-view";

/** Start der Übungsrunde einer Chor-Challenge: nur ihre Lieder, ohne Leben und Bestenliste. */
export function PracticeSetup({
  title,
  songs,
  settings,
  onChange,
  onStart,
}: {
  title: string;
  songs: readonly Chorale[];
  settings: GameSettings;
  onChange: (settings: GameSettings) => void;
  onStart: () => void;
}) {
  return (
    <>
      <div className="relative text-center">
        <div className="absolute top-0 right-0">
          <SoundToggle />
        </div>
        <h2 className="text-ink dark:text-night-text px-12 text-xl font-bold break-words md:text-3xl">
          {title}
        </h2>
        <p className="text-dark dark:text-night-muted mx-auto mt-2 max-w-xl text-sm md:text-base">
          Erkenne die Choräle eurer Challenge an den ersten Takten. Jeder
          erkannte Choral zählt für euren Chor.
        </p>
      </div>
      <ul className="text-ink dark:text-night-text mx-auto flex flex-col gap-1 text-center font-bold">
        {songs.map((song) => (
          <li key={song.id}>
            {song.title}
            {song.eg !== null && ` · EG ${song.eg}`}
          </li>
        ))}
      </ul>
      <MelodyGroup settings={settings} onChange={onChange} />
      <ClefGroup settings={settings} onChange={onChange} />
      <Button
        type="button"
        size="lg"
        className="spiel-action w-full"
        onClick={onStart}
      >
        Los geht&apos;s!
      </Button>
    </>
  );
}
