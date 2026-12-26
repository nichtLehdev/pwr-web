import type { GameSettings } from "./types";

export const DEFAULT_SETTINGS: GameSettings = {
  mode: "auswahl",
  clef: "treble",
  extras: false,
};

/** Eine Bestenliste je Spielart, `id` wie bei `recordKey`. */
export const CHORALE_VARIANTS = [
  { id: "auswahl", label: "Auswahl" },
  { id: "eintippen", label: "Eintippen" },
  { id: "auswahl-extra", label: "Auswahl mit Weihnachtsliedern" },
  { id: "eintippen-extra", label: "Eintippen mit Weihnachtsliedern" },
] as const;

/** Eigener Rekord je Modus, mit und ohne Zusatzlieder. */
export type Records = Record<string, number>;

export function recordKey(
  settings: Pick<GameSettings, "mode" | "extras">,
): string {
  return settings.extras ? `${settings.mode}-extra` : settings.mode;
}

/** Liest gespeicherte Werte vorsichtig; Unbekanntes fällt auf den Standard zurück. */
export function readStored(stored: Record<string, unknown>): {
  settings: GameSettings;
  records: Records;
} {
  const records: Records = {};
  if (stored.records && typeof stored.records === "object") {
    for (const [key, value] of Object.entries(stored.records)) {
      if (typeof value === "number") records[key] = value;
    }
  }
  return {
    settings: {
      mode: stored.mode === "eintippen" ? "eintippen" : "auswahl",
      clef: stored.clef === "bass" ? "bass" : "treble",
      extras: stored.extras === true,
    },
    records,
  };
}
