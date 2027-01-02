/** Zentrale Spiele-Übersicht — Quelle für Übersichtskarten, Shell-Titel, Suche und Statistik. */

export type GameId =
  | "rhythmus"
  | "diktat"
  | "gehoer"
  | "noten-lesen"
  | "griffe"
  | "notenwaage"
  | "choraele";

export type GameDefinition = {
  slug: GameId;
  /** Kurzer Titel für die Spiel-Leiste und Metadata. */
  title: string;
  cardTitle: string;
  cardDescription: string;
  metaDescription: string;
  /** Zusätzliche Begriffe für die Seiten-Suche. */
  searchKeywords: readonly string[];
};

export const GAMES: readonly GameDefinition[] = [
  {
    slug: "rhythmus",
    title: "Rhythmus",
    cardTitle: "Rhythmus-Training",
    cardDescription:
      "Spiel Rhythmen nach oder lies sie vom Notenband ab, von einfachen Vierteln bis zum 6/8-Takt",
    metaDescription:
      "Rhythmus üben: Rhythmen zum Metronom nachspielen oder vom Notenband ablesen, in 15 Stufen bis zum 6/8-Takt.",
    searchKeywords: [
      "rhythmus",
      "rhythmustraining",
      "metronom",
      "takt",
      "tippen",
      "klatschen",
      "timing",
      "notenband",
    ],
  },
  {
    slug: "diktat",
    title: "Rhythmus-Diktat",
    cardTitle: "Rhythmus-Diktat",
    cardDescription:
      "Du hörst einen Rhythmus und suchst die passenden Noten dazu aus",
    metaDescription:
      "Rhythmus-Diktat: einen Rhythmus hören und die passenden Noten dazu finden.",
    searchKeywords: [
      "diktat",
      "rhythmusdiktat",
      "gehörbildung",
      "hören",
      "rhythmus erkennen",
      "notenbild",
    ],
  },
  {
    slug: "gehoer",
    title: "Gehörtraining",
    cardTitle: "Gehörtraining",
    cardDescription:
      "Du hörst zwei Töne: Geht es höher oder tiefer, Schritt oder Sprung?",
    metaDescription:
      "Gehörtraining: zwei Töne hören und erkennen, ob es höher oder tiefer geht, als Schritt oder als Sprung.",
    searchKeywords: [
      "gehör",
      "gehörtraining",
      "gehörbildung",
      "hören",
      "töne",
      "höher tiefer",
      "intervalle",
    ],
  },
  {
    slug: "noten-lesen",
    title: "Noten lesen",
    cardTitle: "Noten lesen",
    cardDescription:
      "Wie heißt die Note? Du übst in dem Schlüssel, den dein Instrument braucht",
    metaDescription:
      "Noten lesen üben im Violin- und Bassschlüssel, für Trompete, Horn, Posaune und Tuba.",
    searchKeywords: [
      "noten",
      "noten lesen",
      "notenlesen",
      "tonnamen",
      "violinschlüssel",
      "bassschlüssel",
      "notenschlüssel",
      "quiz",
    ],
  },
  {
    slug: "griffe",
    title: "Griffe",
    cardTitle: "Griffe",
    cardDescription:
      "Du siehst eine Note und drückst die Ventile oder stellst den Zug ein",
    metaDescription:
      "Griffe und Zugpositionen üben für Trompete, Horn, Tenorhorn, Posaune und Tuba.",
    searchKeywords: [
      "griffe",
      "grifftabelle",
      "ventile",
      "zugposition",
      "trompete",
      "horn",
      "tenorhorn",
      "posaune",
      "tuba",
      "fingersatz",
    ],
  },
  {
    slug: "notenwaage",
    title: "Notenwaage",
    cardTitle: "Notenwaage",
    cardDescription:
      "Leg Noten auf die Waage, bis beide Seiten gleich schwer sind",
    metaDescription:
      "Notenwerte üben: Noten und Pausen auf die Waage legen, bis beide Seiten gleich schwer sind.",
    searchKeywords: [
      "notenwaage",
      "notenwerte",
      "waage",
      "schläge",
      "pausen",
      "rechnen",
      "puzzle",
    ],
  },
  {
    slug: "choraele",
    title: "Choräle-Raten",
    cardTitle: "Choräle-Raten",
    cardDescription:
      "Welcher Choral ist das? Du siehst oder hörst nur die ersten Takte",
    metaDescription:
      "Choräle-Raten: die ersten Takte einer Melodie sehen oder hören und den Choral am Namen oder an der EG-Nummer erkennen.",
    searchKeywords: [
      "choräle",
      "choral",
      "choräle raten",
      "gesangbuch",
      "eg",
      "melodie",
      "gehörbildung",
      "weihnachtslieder",
      "quiz",
    ],
  },
];

/** Angekündigte Spiele ohne Route — nur als Karte auf der Übersicht. */
export const UPCOMING_GAMES: readonly Pick<
  GameDefinition,
  "cardTitle" | "cardDescription"
>[] = [];

export function gameBySlug(
  slug: string | null | undefined,
): GameDefinition | null {
  if (!slug) return null;
  return GAMES.find((g) => g.slug === slug) ?? null;
}
