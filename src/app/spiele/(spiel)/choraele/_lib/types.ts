export type HymnalEntry = { eg: number; title: string };

/** Ein Lied, wie es in `chorales.ts` steht: Melodie noch als kompakter Text. */
export type ChoraleSource = {
  id: string;
  /** Nummer im Stammteil des EG; `null` bei Weihnachtsliedern ohne EG-Nummer. */
  eg: number | null;
  title: string;
  /** Herkunft der Melodie, z. B. „Halle 1704“. */
  source: string;
  key: string;
  time: string;
  /** Weitere Titel, die beim Eintippen gelten. */
  aliases?: string[];
  /** Andere EG-Lieder auf dieselbe Melodie; ihre Nummern und Titel gelten auch. */
  sameMelody?: HymnalEntry[];
  notes: string;
};

export type MelodyNote = {
  /** VexFlow-Tonhöhe wie `bb/4`, `null` bei Pausen. */
  key: string | null;
  /** VexFlow-Dauer ohne Punkt: w, h, q, 8, 16. */
  duration: string;
  dotted: boolean;
  /** Länge in Vierteln. */
  beats: number;
  tie: boolean;
  breath: boolean;
};

export type MelodyBar = {
  notes: MelodyNote[];
  /** Nur gesetzt, wenn die Taktart hier wechselt. */
  time?: string;
  repeatBegin?: boolean;
  repeatEnd?: boolean;
  doubleBar?: boolean;
  /** `inline` = „Fine“ steht mitten im Lied ohne Schlussstrich. */
  fine?: "end" | "inline";
  daCapo?: boolean;
  volta?: "1" | "2";
  /** Taktteil vor einer Klammer: kein Taktstrich am Ende. */
  openEnd?: boolean;
};

export type Chorale = Omit<ChoraleSource, "notes"> & { bars: MelodyBar[] };

export type Clef = "treble" | "bass";
export type GameMode = "auswahl" | "eintippen";

export type GameSettings = {
  mode: GameMode;
  clef: Clef;
  /** Weihnachtslieder ohne EG-Nummer dazunehmen. */
  extras: boolean;
  /** Melodie hören statt Noten sehen. */
  byEar: boolean;
};
