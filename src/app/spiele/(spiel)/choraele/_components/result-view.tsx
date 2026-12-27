"use client";

import { useEffect, type ReactNode } from "react";
import {
  PartyPopper,
  RotateCcw,
  SlidersHorizontal,
  Trophy,
} from "lucide-react";
import { Button } from "@/app/_components/ui/button";
import { Confetti } from "../../../_components/confetti";
import { useGameSounds } from "../../../_components/game-kit";
import type { Chorale } from "../_lib/types";

import { CountUp } from "./count-up";

export type PlayedSong = { song: Chorale; points: number; correct: boolean };

type Props = {
  score: number;
  played: PlayedSong[];
  newRecord: boolean;
  /** Alle Lieder des Vorrats gespielt. */
  allDone: boolean;
  record: number;
  /** Platz in der Bestenliste. */
  ranking: ReactNode;
  onRetry: () => void;
  onSetup: () => void;
};

export function ResultView({
  score,
  played,
  newRecord,
  allDone,
  record,
  ranking,
  onRetry,
  onSetup,
}: Props) {
  const Icon = newRecord ? Trophy : PartyPopper;
  const correct = played.filter((entry) => entry.correct).length;
  const celebrate = newRecord || allDone;
  const { fanfare } = useGameSounds();
  useEffect(() => fanfare(celebrate ? 3 : 1), [fanfare, celebrate]);
  return (
    <div className="space-y-5 pt-2 md:space-y-6">
      {celebrate && <Confetti pieces={50} />}
      <div className="text-center">
        <Icon
          className="spiel-stamp text-primary-ink dark:text-primary mx-auto h-12 w-12 stroke-[1.35] md:h-16 md:w-16"
          aria-hidden
        />
        <h2 className="text-ink dark:text-night-text mt-3 text-lg font-bold md:text-xl">
          {allDone
            ? "Alle Lieder geschafft!"
            : newRecord
              ? "Neuer Rekord!"
              : "Runde beendet"}
        </h2>
        <p className="text-primary-ink dark:text-primary mt-2 text-4xl font-bold tabular-nums md:text-5xl">
          <CountUp value={score} from={0} />{" "}
          <span className="text-xl md:text-2xl">Punkte</span>
        </p>
        <p className="text-dark dark:text-night-muted mt-2 text-sm font-medium">
          {correct} von {played.length} erkannt
          {!newRecord && record > 0 && ` · Dein Rekord: ${record} Punkte`}
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
        <Button
          type="button"
          size="lg"
          className="spiel-action gap-2"
          onClick={onRetry}
        >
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
          Spielart ändern
        </Button>
      </div>

      {ranking}

      <ul
        aria-label="Gespielte Lieder"
        className="border-rule dark:border-night-rule border-t"
      >
        {played.map(({ song, points, correct: wasCorrect }, index) => (
          <li
            key={song.id}
            style={{ animationDelay: `${Math.min(index * 60, 900)}ms` }}
            className="choral-auftritt border-rule dark:border-night-rule text-ink dark:text-night-text flex items-baseline justify-between gap-3 border-b py-2 text-sm md:text-base"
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
