"use client";

import { useEffect, useState } from "react";
import { Play, Square } from "lucide-react";
import { Button } from "@/app/_components/ui/button";
import { loadVolume, VOLUME_CHANGED_EVENT } from "../../../_lib/volume";

/** Statt der Noten, solange nach Gehör geraten wird. */
export function ListenPanel({
  playing,
  bars,
  onToggle,
}: {
  playing: boolean;
  /** Offene Takte, ohne Auftakt. */
  bars: number;
  onToggle: () => void;
}) {
  const [silent, setSilent] = useState(false);
  useEffect(() => {
    const check = () => setSilent(loadVolume() === 0);
    check();
    window.addEventListener(VOLUME_CHANGED_EVENT, check);
    return () => window.removeEventListener(VOLUME_CHANGED_EVENT, check);
  }, []);
  const Icon = playing ? Square : Play;
  return (
    <div className="spiel-karte border-rule bg-rule/25 dark:border-night-rule dark:bg-night-raised flex min-h-[104px] flex-col items-center justify-center gap-2 border p-4 text-center">
      <Button
        type="button"
        size="lg"
        variant="outline"
        className="min-h-14 gap-2 px-6 text-lg"
        onClick={onToggle}
      >
        <Icon className="h-6 w-6" aria-hidden />
        {playing ? "Stopp" : "Anhören"}
      </Button>
      <p className="text-dark dark:text-night-muted text-sm">
        {silent
          ? "Die Lautstärke steht auf null. Du änderst sie oben am Lautsprecher."
          : `Du hörst die ersten ${bars} Takte, so oft du willst.`}
      </p>
    </div>
  );
}
