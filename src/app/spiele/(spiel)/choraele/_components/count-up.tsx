"use client";

import { useEffect, useRef, useState } from "react";

const DURATION_MS = 600;

/** Zahl, die zum neuen Wert hochzählt; ohne Bewegung springt sie sofort. */
export function CountUp({ value, from }: { value: number; from?: number }) {
  const [shown, setShown] = useState(from ?? value);
  const shownRef = useRef(shown);

  useEffect(() => {
    const begin = shownRef.current;
    if (begin === value) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const startedAt = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const part = still ? 1 : Math.min(1, (now - startedAt) / DURATION_MS);
      const eased = 1 - (1 - part) ** 3;
      shownRef.current = Math.round(begin + (value - begin) * eased);
      setShown(shownRef.current);
      if (part < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);

  return (
    <>
      <span aria-hidden>{shown}</span>
      <span className="sr-only">{value}</span>
    </>
  );
}
