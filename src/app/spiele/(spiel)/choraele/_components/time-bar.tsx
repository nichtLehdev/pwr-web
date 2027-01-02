"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

const TICK_MS = 100;

/** Restliche Sekunden bis `deadline`; `null` hält die Uhr an. */
export function useCountdown(
  deadline: number | null,
  onExpire: () => void,
): number | null {
  const [left, setLeft] = useState<{ deadline: number; ms: number } | null>(
    null,
  );
  const expireRef = useRef(onExpire);
  useEffect(() => {
    expireRef.current = onExpire;
  });

  useEffect(() => {
    if (deadline === null) return;
    const tick = () => {
      const ms = Math.max(0, deadline - Date.now());
      setLeft({ deadline, ms });
      if (ms === 0) {
        window.clearInterval(id);
        expireRef.current();
      }
    };
    const id = window.setInterval(tick, TICK_MS);
    tick();
    return () => window.clearInterval(id);
  }, [deadline]);

  if (left === null) return null;
  return Math.ceil(left.ms / 1000);
}

export function TimeBar({
  secondsLeft,
  limitMs,
}: {
  secondsLeft: number;
  limitMs: number;
}) {
  const share = Math.min(1, (secondsLeft * 1000) / limitMs);
  const urgent = secondsLeft <= 5;
  return (
    <div
      role="timer"
      aria-label={`Noch ${secondsLeft} Sekunden`}
      className="text-ink dark:text-night-text flex items-center gap-2 text-sm font-bold tabular-nums"
    >
      <span className="bg-rule dark:bg-night-rule h-2 flex-1 overflow-hidden rounded-full!">
        <span
          className={cn(
            "block h-full rounded-full! transition-[width] duration-1000 ease-linear motion-reduce:transition-none",
            urgent ? "bg-red-600" : "bg-primary",
          )}
          style={{ width: `${share * 100}%` }}
        />
      </span>
      <span className={cn("w-8 text-right", urgent && "text-red-600")}>
        {secondsLeft} s
      </span>
    </div>
  );
}
