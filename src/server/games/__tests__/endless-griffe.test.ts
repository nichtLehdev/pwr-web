import { describe, expect, it, jest } from "@jest/globals";
import { ENDLESS_AHEAD } from "@/app/spiele/_lib/endless-rules";
import { reportEndless, type EndlessDb } from "../endless";

/** Geschrieben A4 auf der B-Trompete: 1+2 regulär, 3 Hilfsgriff. */
const a4 = { letter: "A", octave: 4, alter: 0 };

async function report(fingering: string[]) {
  const db = {
    gameEndlessRun: {
      findFirst: jest.fn(async () => ({
        id: "r",
        game: "griffe",
        variant: "trumpet_bb",
        score: 0,
        hearts: 3,
        startedAt: new Date(Date.now() - 5000),
        state: {
          issued: Array.from({ length: ENDLESS_AHEAD + 1 }, () => a4),
          answers: [],
        },
      })),
      update: jest.fn(async () => ({})),
    },
  } as unknown as EndlessDb;
  return reportEndless(db, "p", "r", 0, [
    { label: JSON.stringify(fingering), ms: 2000 },
  ]);
}

describe("Endlos Griffe", () => {
  it.each([
    [["1", "2"], 1, 3],
    [["3"], 0, 3],
    [["2"], 0, 2],
  ])(
    "%j gibt %i Punkte und lässt %i Herzen",
    async (fingering, score, hearts) => {
      await expect(report(fingering)).resolves.toMatchObject({ score, hearts });
    },
  );
});
