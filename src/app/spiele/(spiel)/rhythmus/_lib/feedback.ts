import { starsFor, type Stars } from "../../../_lib/rewards";
import { pulseOf, secPerTick } from "../../../_lib/rhythm/ticks";
import type { Attempt } from "./conductor";

export { starsFor, type Stars };

export type SessionSummary = {
  percent: number;
  stars: Stars;
  tips: string[];
  /** Die Stelle, an der sich Üben am meisten lohnt. */
  focusAttempt: Attempt | null;
  bpm: number;
};

const MIN_SAMPLES = 4;
/** Anteil eines Schlags, ab dem eine Tendenz spürbar und nicht bloß Streuung ist. */
const BIAS_BEAT_FRACTION = 0.045;

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] ?? 0;
}

type Sample = { beats: number; offBeat: boolean };

function timingSamples(attempts: readonly Attempt[]): Sample[] {
  return attempts.flatMap((attempt) => {
    const { pulseTicks } = pulseOf(attempt.timeSignature);
    const pulseMs = pulseTicks * secPerTick(attempt.bpm) * 1000;
    return attempt.notes.flatMap((note) =>
      note.deltaMs === null
        ? []
        : [
            {
              beats: note.deltaMs / pulseMs,
              offBeat: note.tick % pulseTicks !== 0,
            },
          ],
    );
  });
}

/** Sagt in Worten, was als Nächstes zu üben ist. Höchstens drei Punkte, Wichtigstes zuerst. */
export function buildTips(attempts: readonly Attempt[]): string[] {
  const notes = attempts.flatMap((a) => a.notes);
  if (notes.length === 0) return [];
  const tips: string[] = [];

  const missedShare =
    notes.filter((n) => n.verdict === "missed").length / notes.length;
  if (missedShare > 0.25) {
    tips.push(
      "Ein paar Noten hast du verpasst. Lies schon ein Stück voraus und zähl leise mit.",
    );
  }

  const samples = timingSamples(attempts);
  if (samples.length >= MIN_SAMPLES) {
    const bias = median(samples.map((s) => s.beats));
    if (bias < -BIAS_BEAT_FRACTION) {
      tips.push("Du bist meistens etwas zu früh. Warte auf den Klick.");
    } else if (bias > BIAS_BEAT_FRACTION) {
      tips.push(
        "Du bist meistens etwas zu spät. Atme früher ein, wie beim Blasen.",
      );
    }

    const onBeat = samples
      .filter((s) => !s.offBeat)
      .map((s) => Math.abs(s.beats));
    const offBeat = samples
      .filter((s) => s.offBeat)
      .map((s) => Math.abs(s.beats));
    if (
      onBeat.length >= MIN_SAMPLES &&
      offBeat.length >= MIN_SAMPLES &&
      median(offBeat) > median(onBeat) * 1.6
    ) {
      tips.push(
        "Die Schläge triffst du gut, die Noten dazwischen noch nicht so genau. Zähl mit: „eins und zwei und“.",
      );
    }
  }

  const held = notes.filter((n) => n.length !== null);
  if (held.length >= MIN_SAMPLES) {
    const short = held.filter((n) => n.length === "short").length / held.length;
    const long = held.filter((n) => n.length === "long").length / held.length;
    if (short > 0.25) {
      tips.push(
        "Lange Noten hältst du zu kurz. Bleib auf der Taste, bis die Note zu Ende ist.",
      );
    }
    if (long > 0.25) {
      tips.push(
        "Vor Pausen lässt du zu spät los. Lass genau dann los, wenn die Pause anfängt.",
      );
    }
  }

  if (tips.length === 0) {
    tips.push(
      "Dein Timing sitzt. Probier die nächste Stufe oder spiel diese im Notenband.",
    );
  }
  return tips.slice(0, 3);
}

export function summarize(attempts: readonly Attempt[]): SessionSummary {
  const percent =
    attempts.length === 0
      ? 0
      : Math.round(
          (attempts.reduce((sum, a) => sum + a.accuracy, 0) / attempts.length) *
            100,
        );
  const focusAttempt = attempts.reduce<Attempt | null>(
    (worst, attempt) =>
      !worst || attempt.accuracy < worst.accuracy ? attempt : worst,
    null,
  );
  return {
    percent,
    stars: starsFor(percent),
    tips: buildTips(attempts),
    focusAttempt,
    bpm: attempts[attempts.length - 1]?.bpm ?? 0,
  };
}
