"use client";

import { Check, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { GAME_FOCUS_RING } from "../../../_lib/focus-ring";

export type AnswerChoice = { id: string; label: string; correct: boolean };

type Props = {
  label: string;
  choices: AnswerChoice[];
  /** Gewählte Antwort: Dann zeigt das Raster kurz, was stimmt. */
  pickedId: string | null;
  onPick: (choice: AnswerChoice, button: HTMLElement) => void;
  big?: boolean;
};

export function AnswerGrid({ label, choices, pickedId, onPick, big }: Props) {
  const locked = pickedId !== null;
  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        "grid gap-2",
        big ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-1 sm:grid-cols-2",
      )}
    >
      {choices.map((choice, index) => {
        const right = locked && choice.correct;
        const wrong = choice.id === pickedId && !choice.correct;
        return (
          <div
            key={choice.id}
            className="choral-auftritt grid"
            style={{ animationDelay: `${index * 45}ms` }}
          >
            <button
              type="button"
              disabled={locked}
              onClick={(event) => onPick(choice, event.currentTarget)}
              className={cn(
                "spiel-answer flex min-h-12 items-center justify-between gap-2 border-2 px-3 py-2.5 text-left font-bold transition-[opacity,background-color,color] active:scale-[0.99] motion-reduce:transition-none",
                big ? "text-lg tabular-nums" : "text-sm md:text-base",
                GAME_FOCUS_RING,
                right || wrong ? "disabled:opacity-100" : "disabled:opacity-40",
                right &&
                  "border-ink bg-ink text-paper dark:border-night-text dark:bg-night-text dark:text-night choral-treffer",
                wrong &&
                  "spiel-shake border-red-700 bg-red-700/10 text-red-800 dark:border-red-500 dark:bg-red-500/15 dark:text-red-200",
                !right &&
                  !wrong &&
                  "border-rule text-ink dark:border-night-rule dark:text-night-text",
              )}
            >
              {choice.label}
              {right && (
                <Check className="h-5 w-5 shrink-0 stroke-[3]" aria-hidden />
              )}
              {wrong && (
                <X className="h-5 w-5 shrink-0 stroke-[3]" aria-hidden />
              )}
            </button>
          </div>
        );
      })}
    </div>
  );
}
