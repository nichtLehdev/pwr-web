import {
  intervalLabel,
  INTERVALS,
  isIntervalId,
  tuneFor,
  type IntervalId,
} from "../(spiel)/gehoer/_lib/intervals";
import type { ToniMood } from "../_components/toni";
import { CHALLENGE_PASS_PERCENT } from "./learning-path";
import { scopedKey } from "./profiles/scope";
import { hasSteadyTempo, LEVELS, type Level } from "./rhythm/levels";

export type TutorialDemo =
  | "call-response"
  | "no-gap"
  | "tempo-up"
  | "dot-half"
  | "dot-quarter"
  | "dot-eighth"
  | "band"
  | "challenge"
  | "daily"
  | "endless"
  | "note-name"
  | "valves"
  | "scale"
  | "weigh"
  | "dictation"
  | "higher-lower"
  | "same-tone"
  | "lower-tone"
  | "two-tones"
  | "step-leap"
  | "interval";

/** Ein Takt in echter Notenschrift mit den Schlägen darunter, Tokens wie in `parseCell`. */
export type NoteDemo = { notes: string; meter?: "3/4" | "6/8" };

export type TutorialStep = {
  title: string;
  text: string;
  mood: ToniMood;
  demo: TutorialDemo | NoteDemo;
  /** Breite der Halbtontreppe bei `demo: "interval"`. */
  semitones?: number;
};

const note = (
  title: string,
  text: string,
  notes: string,
  meter?: NoteDemo["meter"],
): TutorialStep => ({
  title,
  text,
  mood: "idle",
  demo: { notes, meter },
});

const TEMPO_STEPS: readonly TutorialStep[] = [
  {
    title: "Jetzt wird es schneller",
    text: "Ab hier passt sich das Tempo an, bis der Abschnitt zu Ende ist: Zwei saubere Figuren, und es wird etwas schneller. Hakt es, wird es wieder langsamer.",
    mood: "play",
    demo: "tempo-up",
  },
];

function intervalText(id: IntervalId): string {
  const { semitones } = INTERVALS[id];
  if (semitones === 0) return "Zweimal genau derselbe Ton.";
  const size = semitones === 1 ? "Ein Halbton" : `${semitones} Halbtöne`;
  const tune = tuneFor(id, "up");
  return tune
    ? `${size} Abstand. Denk an „${tune}“: So klingen die ersten beiden Töne.`
    : `${size} Abstand. Nach der Antwort kannst du ihn mit den anderen vergleichen.`;
}

const INTERVAL_TUTORIALS = Object.fromEntries(
  Object.keys(INTERVALS)
    .filter(isIntervalId)
    .map((id): [string, readonly TutorialStep[]] => [
      `intervall-${id}`,
      [
        {
          title: intervalLabel(id, true),
          text: intervalText(id),
          mood: "listen",
          demo: "interval",
          semitones: INTERVALS[id].semitones,
        },
      ],
    ]),
) as Record<`intervall-${IntervalId}`, readonly TutorialStep[]>;

/** Was Toni erklärt, bevor etwas zum ersten Mal drankommt. Kurz halten: zwei Sätze. */
export const TUTORIALS = {
  "rhythmus-start": [
    {
      title: "Hör zu, dann spiel nach",
      text: "Ich spiele dir einen Takt vor. Dann zähle ich bis vier, und du spielst ihn genau so nach.",
      mood: "listen",
      demo: "call-response",
    },
  ],
  // Bevor ein Notenwert zum ersten Mal drankommt; die Kennung ist die der Rhythmus-Stufe.
  "noten-viertel-halbe": [
    note(
      "Die Viertelnote",
      "Eine Viertel dauert einen Schlag. Wir sagen dazu „ta“.",
      "q q q q",
    ),
    note(
      "Die halbe Note",
      "Eine Halbe dauert zwei Schläge: „ta-a“. Halt den Knopf, bis der zweite Schlag vorbei ist.",
      "h h",
    ),
  ],
  "noten-ganze-pausen": [
    note(
      "Die ganze Note",
      "Eine Ganze dauert vier Schläge, also den ganzen Takt. Halt sie bis zum Schluss.",
      "w",
    ),
    note(
      "Pausen",
      "In einer Pause spielst du nicht und lässt los. Die Viertelpause dauert einen Schlag, die halbe Pause zwei.",
      "q rq rh",
    ),
  ],
  "noten-dreier": [
    note(
      "Der Dreiertakt",
      "Jetzt hat ein Takt nur drei Schläge: eins, zwei, drei. Die untere 4 heißt, dass jeder Schlag eine Viertel ist.",
      "q q q",
      "3/4",
    ),
    {
      title: "Der Punkt hinter der Note",
      text: "Ein Punkt macht eine Note um die Hälfte länger. Eine Halbe dauert zwei Schläge, die Hälfte davon ist einer: Mit Punkt sind es drei.",
      mood: "listen",
      demo: "dot-half",
    },
    note(
      "Die punktierte Halbe",
      "Sie füllt den ganzen Dreiertakt. Halt den Knopf alle drei Schläge lang: „ta-a-a“.",
      "hd",
      "3/4",
    ),
  ],
  "noten-achtel": [
    note(
      "Achtelnoten",
      "Zwei Achtel teilen sich einen Schlag. Sag „ti-ti“, beide gleich lang.",
      "8 8 8 8 q q",
    ),
  ],
  "noten-achtelpausen": [
    note(
      "Die Achtelpause",
      "Eine Achtelpause ist ein halber Schlag Stille. Die Achtel danach kommt kurz nach dem Schlag.",
      "r8 8 r8 8 q q",
    ),
  ],
  "noten-punktiert": [
    {
      title: "Der Punkt, noch einmal",
      text: "Weißt du noch? Der Punkt macht eine Note um die Hälfte länger. Eine Viertel dauert einen Schlag, mit Punkt sind es anderthalb.",
      mood: "listen",
      demo: "dot-quarter",
    },
    note(
      "Die punktierte Viertel",
      "Nach anderthalb Schlägen fehlt noch ein halber bis zum nächsten Schlag. Genau da passt eine Achtel: „ta-a ti“.",
      "qd 8 qd 8",
    ),
  ],
  "noten-synkopen": [
    note(
      "Synkopen",
      "Der Ton kommt zwischen zwei Schlägen und klingt über den nächsten Schlag hinweg: „ti ta ti“.",
      "8 q 8 q q",
    ),
  ],
  "noten-sechzehntel": [
    note(
      "Sechzehntel",
      "Vier Sechzehntel passen auf einen Schlag. Sag schnell „ti-ri-ti-ri“.",
      "16 16 16 16 16 16 16 16 q q",
    ),
  ],
  "noten-achtel-sechzehntel": [
    note(
      "Achtel und Sechzehntel",
      "Eine Achtel und zwei Sechzehntel füllen zusammen einen Schlag: „ti ti-ri“ oder „ti-ri ti“.",
      "8 16 16 16 16 8 q q",
    ),
  ],
  "noten-punktierte-achtel": [
    {
      title: "Der Punkt bei der Achtel",
      text: "Auch hier macht der Punkt die Note um die Hälfte länger. Eine Achtel sind zwei Sechzehntel, mit Punkt sind es drei.",
      mood: "listen",
      demo: "dot-eighth",
    },
    note(
      "Die punktierte Achtel",
      "Drei Sechzehntel lang, dann bleibt für den Rest des Schlags nur eine kurze Sechzehntel. Das klingt hüpfend.",
      "8d 16 8d 16 q q",
    ),
  ],
  "noten-sechzehntel-synkopen": [
    note(
      "Sechzehntel-Synkopen",
      "Die Achtel steht jetzt in der Mitte des Schlags, mit je einer Sechzehntel davor und danach.",
      "16 8 16 16 8 16 q q",
    ),
  ],
  "noten-triolen": [
    note(
      "Triolen",
      "Drei Triolen-Achtel teilen sich einen Schlag, alle gleich lang: „tri-o-le“.",
      "t t t t t t q q",
    ),
  ],
  "noten-sechsachtel": [
    note(
      "Der 6/8-Takt",
      "Sechs Achtel in zwei Gruppen. Du zählst zwei große Schläge mit je drei Achteln.",
      "8 8 8 8 8 8",
      "6/8",
    ),
  ],
  "rhythmus-ohne-pause": [
    {
      title: "Ab jetzt ohne Pause",
      text: "Bisher hast du nach dem Vorspielen einen Takt zum Einzählen bekommen. Ab jetzt geht es direkt weiter: Dein Takt beginnt, sobald meiner aufhört.",
      mood: "play",
      demo: "no-gap",
    },
  ],
  // Je Abschnitt einmal, vor der ersten Stufe, in der das Tempo wieder mitwächst.
  "rhythmus-tempo-2": TEMPO_STEPS,
  "rhythmus-tempo-3": TEMPO_STEPS,
  "rhythmus-tempo-4": TEMPO_STEPS,
  "rhythmus-band": [
    {
      title: "Jetzt liest du selbst",
      text: "Die Noten fahren auf die Linie zu. Spiel jede Note genau, wenn sie die Linie berührt. Ich spiele diesmal nicht vor.",
      mood: "happy",
      demo: "band",
    },
  ],
  challenge: [
    {
      title: "Zeig, was du kannst",
      text: `Die Challenge mischt alles aus dem Abschnitt. Du hast drei Mal Puste, mit ${CHALLENGE_PASS_PERCENT} % geht der nächste Abschnitt auf.`,
      mood: "play",
      demo: "challenge",
    },
  ],
  daily: [
    {
      title: "Jeden Tag ein bisschen",
      text: "Das Tagestraining mischt Stufen, die du schon geschafft hast. Es gibt eins am Tag, dafür mit doppelten XP.",
      mood: "happy",
      demo: "daily",
    },
  ],
  endless: [
    {
      title: "Wie weit kommst du?",
      text: "Endlos wird immer schwerer, bis dir die Puste ausgeht. Mit Internet zählt dein Lauf für die Bestenliste.",
      mood: "play",
      demo: "endless",
    },
  ],
  "noten-lesen-start": [
    {
      title: "Welche Note ist das?",
      text: "Schau, wo die Note im Notensystem sitzt, und tipp ihren Namen.",
      mood: "listen",
      demo: "note-name",
    },
  ],
  "griffe-start": [
    {
      title: "Zeig mir den Griff",
      text: "Du siehst eine Note. Drück die passenden Ventile oder stell den Zug ein, dann bestätige.",
      mood: "idle",
      demo: "valves",
    },
  ],
  "notenwaage-start": [
    {
      title: "Bring die Waage ins Gleichgewicht",
      text: "Links liegen Noten. Leg rechts Noten drauf, die zusammen genauso lange dauern.",
      mood: "happy",
      demo: "scale",
    },
  ],
  "notenwaage-wiegen": [
    {
      title: "Erst überlegen, dann wiegen",
      text: "Ab jetzt bewegt sich die Waage erst, wenn du auf Wiegen drückst. Rechne vorher gut nach.",
      mood: "listen",
      demo: "weigh",
    },
  ],
  "diktat-start": [
    {
      title: "Hör genau hin",
      text: "Ich spiele dir einen Rhythmus vor. Such die Noten aus, die genau so klingen.",
      mood: "listen",
      demo: "dictation",
    },
  ],
  "gehoer-start": [
    {
      title: "Höher oder tiefer?",
      text: "Ich spiele dir zwei Töne vor. Geht der zweite nach oben oder nach unten?",
      mood: "listen",
      demo: "higher-lower",
    },
  ],
  "gehoer-gleich": [
    {
      title: "Manchmal bleibt er",
      text: "Ab jetzt kann der zweite Ton auch genau derselbe sein. Dann tippst du auf Gleich.",
      mood: "listen",
      demo: "same-tone",
    },
  ],
  ...INTERVAL_TUTORIALS,
  "gehoer-passt": [
    {
      title: "Passt oder reibt?",
      text: "Manche Töne klingen zusammen ruhig, sie passen. Andere flirren und wollen weiter, sie reiben sich.",
      mood: "listen",
      demo: "two-tones",
    },
  ],
  "gehoer-klein-gross": [
    {
      title: "Klein oder groß",
      text: "Sekunde, Terz, Sexte und Septime gibt es in zwei Größen. Bisher hast du die große gehört, die kleine ist einen Halbton enger.",
      mood: "listen",
      demo: "interval",
      semitones: 3,
    },
  ],
  "gehoer-abwaerts": [
    {
      title: "Jetzt geht es runter",
      text: "Dieselben Abstände wie bisher, aber der zweite Ton ist der tiefere.",
      mood: "listen",
      demo: "lower-tone",
    },
  ],
  "gehoer-zusammen": [
    {
      title: "Beide zugleich",
      text: "Jetzt klingen beide Töne gleichzeitig. Hör, wie weit sie auseinander liegen und ob sie sich reiben.",
      mood: "listen",
      demo: "two-tones",
    },
  ],
  "gehoer-schritt": [
    {
      title: "Schritt oder Sprung?",
      text: "Ein Schritt geht zum Nachbarton, wie auf der Tonleiter. Beim Sprung lässt du Töne aus.",
      mood: "listen",
      demo: "step-leap",
    },
  ],
} satisfies Record<string, readonly TutorialStep[]>;

export type TutorialId = keyof typeof TUTORIALS;

/** Der Hinweis aufs mitwachsende Tempo, vor jeder Rhythmus-Stufe, die nicht festes Tempo hat. */
export function tempoTutorialFor(level: Level): TutorialId | null {
  if (hasSteadyTempo(level)) return null;
  const groups = [...new Set(LEVELS.map((l) => l.group))];
  const id = `rhythmus-tempo-${groups.indexOf(level.group) + 1}`;
  return id in TUTORIALS ? (id as TutorialId) : null;
}

/** Die Notenerklärung zu einer Rhythmus-Stufe, falls diese etwas Neues bringt. */
export function noteTutorialFor(levelId: string): TutorialId | null {
  const id = `noten-${levelId}`;
  return id in TUTORIALS ? (id as TutorialId) : null;
}

const SEEN_KEY = "pwr.spiele.v1.tutorials";

/** Je Profil, damit Geschwister auf demselben Login die Erklärung auch sehen. */
export function loadSeenTutorials(): Set<string> {
  try {
    const raw = localStorage.getItem(scopedKey(SEEN_KEY));
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return new Set(
      Array.isArray(parsed)
        ? parsed.filter((id): id is string => typeof id === "string")
        : [],
    );
  } catch {
    return new Set();
  }
}

export function markTutorialsSeen(ids: readonly TutorialId[]): void {
  try {
    const seen = loadSeenTutorials();
    for (const id of ids) seen.add(id);
    localStorage.setItem(scopedKey(SEEN_KEY), JSON.stringify([...seen]));
  } catch {
    /* Ohne Speicher kommt die Erklärung eben wieder. */
  }
}

export function unseenTutorials(
  ids: readonly (TutorialId | null | undefined)[],
): TutorialId[] {
  const seen = loadSeenTutorials();
  return ids.filter((id): id is TutorialId => !!id && !seen.has(id));
}
