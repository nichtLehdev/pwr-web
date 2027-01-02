"use client";

import Link from "next/link";
import { UserPlus } from "lucide-react";
import { cn } from "@/lib/utils";
import { GAME_FOCUS_RING } from "../_lib/focus-ring";
import { useOptionalProfiles } from "./profiles";

/** Wer ohne Spielprofil spielt, erfährt hier, dass nichts zählt und was zu tun ist. */
export function ProfileHint({ className }: { className?: string }) {
  const profiles = useOptionalProfiles();
  if (!profiles || profiles.status === "loading" || profiles.active)
    return null;
  const anon = profiles.status === "anon";
  return (
    <section
      aria-label="Spielprofil"
      className={cn(
        "border-primary flex flex-col gap-3 rounded-[var(--spiel-corner,1rem)] border-2 p-4 sm:flex-row sm:items-center",
        className,
      )}
    >
      <UserPlus
        className="text-primary-ink dark:text-primary h-8 w-8 shrink-0"
        aria-hidden
      />
      <div className="text-ink dark:text-night-text min-w-0 flex-1">
        <p className="text-lg font-extrabold">Du spielst ohne Spielprofil</p>
        <p className="text-sm">
          Nur Runden mit Spielprofil zählen für Ligen und Bestenlisten.{" "}
          {anon
            ? "Melde dich an und leg danach dein Spielprofil an, das Konto allein reicht nicht."
            : "Dein Konto auf der Website allein reicht nicht."}
        </p>
      </div>
      <Link
        href={anon ? "/login?callbackUrl=/spiele/profile" : "/spiele/profile"}
        className={cn(
          "on-orange bg-primary text-ink flex min-h-11 shrink-0 items-center justify-center rounded-[var(--spiel-corner,1rem)] px-4 font-extrabold",
          GAME_FOCUS_RING,
        )}
      >
        {anon ? "Anmelden" : "Spielprofil anlegen"}
      </Link>
    </section>
  );
}
