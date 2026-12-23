"use client";

import {
  PartyPopper,
  RotateCcw,
  SlidersHorizontal,
  Trophy,
} from "lucide-react";
import { Button } from "@/app/_components/ui/button";
import type { Chorale } from "../_lib/types";

export type PlayedSong = { song: Chorale; points: number; correct: boolean };

type Props = {
  score: number;
  played: PlayedSong[];
  newRecord: boolean;
  record: number;
  onRetry: () => void;
  onSetup: () => void;
};

export function ResultView({
  score,
  played,
  newRecord,
  record,
  onRetry,
  onSetup,
}: Props) {
  const Icon = newRecord ? Trophy : PartyPopper;
  const correct = played.filter((entry) => entry.correct).length;
  return (
    <div className="space-y-5 pt-2 md:space-y-6">
      <div className="text-center">
        <Icon
          className="text-primary-ink dark:text-primary mx-auto h-12 w-12 stroke-[1.35] md:h-16 md:w-16"
          aria-hidden
        />
        <h2 className="text-ink dark:text-night-text mt-3 text-lg font-bold md:text-xl">
          {newRecord ? "Neuer Rekord!" : "Runde beendet"}
        </h2>
        <p className="text-primary-ink dark:text-primary mt-2 text-4xl font-bold tabular-nums md:text-5xl">
          {score} <span className="text-xl md:text-2xl">Punkte</span>
        </p>
        <p className="text-dark dark:text-night-muted mt-2 text-sm font-medium">
          {correct} von {played.length} erkannt
          {!newRecord && record > 0 && ` · Dein Rekord: ${record} Punkte`}
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
        <Button type="button" size="lg" className="gap-2" onClick={onRetry}>
          <RotateCcw className="h-5 w-5" aria-hidden />
          Nochmal spielen
        </Button>
        <Button
          type="button"
          variant="outline"
          size="lg"
          className="gap-2"
          onClick={onSetup}
        >
          <SlidersHorizontal className="h-5 w-5" aria-hidden />
          Setup ändern
        </Button>
      </div>

      <ul
        aria-label="Gespielte Lieder"
        className="border-rule dark:border-night-rule border-t"
      >
        {played.map(({ song, points, correct: wasCorrect }) => (
          <li
            key={song.id}
            className="border-rule dark:border-night-rule text-ink dark:text-night-text flex items-baseline justify-between gap-3 border-b py-2 text-sm md:text-base"
          >
            <span>
              {song.title}
              {song.eg !== null && (
                <span className="text-dark dark:text-night-muted">
                  {" "}
                  · EG {song.eg}
                </span>
              )}
            </span>
            <span className="shrink-0 font-bold tabular-nums">
              {wasCorrect ? `+${points}` : "nicht erkannt"}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
