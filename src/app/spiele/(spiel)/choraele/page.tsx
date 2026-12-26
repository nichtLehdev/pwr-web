import type { Metadata } from "next";
import { gameBySlug } from "../../_lib/games";
import { ChoraleGame } from "./_components/chorale-game";

const game = gameBySlug("choraele")!;

export const metadata: Metadata = {
  title: game.title,
  description: game.metaDescription,
};

export default function ChoraelePage() {
  return <ChoraleGame />;
}
