import { CHORALE_VARIANTS } from "../(spiel)/choraele/_lib/records";
import { GRIFFE_INSTRUMENTS } from "../(spiel)/griffe/_lib/types";
import { INSTRUMENTS } from "../(spiel)/noten-lesen/_lib/types";

type Variant = { id: string; label: string };

export function rhythmVariantLabel(variant: string): string {
  return `${variant.startsWith("band") ? "Notenband" : "Nachspielen"}, ${variant.endsWith("hold") ? "Halten" : "Tippen"}`;
}

/** Name einer Bestenliste innerhalb ihres Spiels, etwa das Instrument. */
export function variantLabel(game: string, variant: string): string {
  if (game === "rhythmus") return rhythmVariantLabel(variant);
  const lists: Record<string, readonly Variant[]> = {
    "noten-lesen": INSTRUMENTS,
    griffe: GRIFFE_INSTRUMENTS,
    choraele: CHORALE_VARIANTS,
  };
  return lists[game]?.find((v) => v.id === variant)?.label ?? variant;
}

export function scoreUnit(game: string): string {
  return game === "rhythmus" || game === "choraele" ? "Punkte" : "richtig";
}
