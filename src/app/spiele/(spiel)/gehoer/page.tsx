import type { Metadata } from "next";
import { gameBySlug } from "../../_lib/games";
import { EarGame } from "./_components/ear-game";

const game = gameBySlug("gehoer")!;

export const metadata: Metadata = {
  title: game.title,
  description: game.metaDescription,
};

export default function GehoerSpielPage() {
  return <EarGame />;
}
