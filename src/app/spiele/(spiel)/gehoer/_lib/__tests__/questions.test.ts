import { describe, expect, it } from "@jest/globals";
import { DAILY_ID } from "../../../../_lib/learning-path";
import { seededRng } from "../../../../_lib/seeded-rng";
import { CATALOGUE, midi } from "../../../choraele/_lib/catalogue";
import { INTERVALS, isIntervalId, tuneFor } from "../intervals";
import { buildEarRun, EAR_PATH } from "../path";
import { HIGHEST_MIDI, LOWEST_MIDI, midiToHz } from "../pitch";
import { answersOf, secondTone, type Question } from "../questions";

const ids = [
  ...EAR_PATH.stages.map((s) => s.id),
  ...EAR_PATH.sections.map((s) => EAR_PATH.challengeId(s.index)),
  DAILY_ID,
];

function expectSound({ exercise, first, second, answer }: Question) {
  const delta = second - first;
  const size = Math.abs(delta);
  for (const midi of [first, second]) {
    expect(midi).toBeGreaterThanOrEqual(LOWEST_MIDI);
    expect(midi).toBeLessThanOrEqual(HIGHEST_MIDI);
  }
  expect(answersOf(exercise)).toContain(answer);
  if (exercise.kind === "interval") {
    // Auch die Vergleichstöne der anderen Antworten müssen im Umfang liegen.
    for (const id of exercise.intervals) {
      const other = secondTone(first, id, exercise.mode);
      expect(other).toBeGreaterThanOrEqual(LOWEST_MIDI);
      expect(other).toBeLessThanOrEqual(HIGHEST_MIDI);
    }
    if (!isIntervalId(answer)) throw new Error(answer);
    return expect(second).toBe(secondTone(first, answer, exercise.mode));
  }
  if (answer === "same") return expect(delta).toBe(0);
  if (answer === "higher") expect(delta).toBeGreaterThan(0);
  if (answer === "lower") expect(delta).toBeLessThan(0);
  if (answer === "step") return expect(size).toBeLessThanOrEqual(2);
  const [min, max] =
    exercise.kind === "step" ? exercise.leap : exercise.distance;
  expect(size).toBeGreaterThanOrEqual(min);
  expect(size).toBeLessThanOrEqual(max);
}

describe("Gehörtraining", () => {
  it.each(ids)("stellt in %s Töne, die zur Antwort passen", (id) => {
    for (let seed = 0; seed < 50; seed++) {
      buildEarRun(id, {}, seededRng(seed)).questions.forEach(expectSound);
    }
  });

  it("stellt 8 Aufgaben je Stufe und 10 je Challenge", () => {
    expect(buildEarRun("weit").questions).toHaveLength(8);
    expect(buildEarRun("challenge-1").questions).toHaveLength(10);
  });

  it("verteilt die Antworten gleichmäßig", () => {
    const answers = buildEarRun("gleich").questions.map((q) => q.answer);
    for (const answer of ["higher", "lower", "same"]) {
      const count = answers.filter((a) => a === answer).length;
      expect(count).toBeGreaterThanOrEqual(2);
      expect(count).toBeLessThanOrEqual(3);
    }
  });

  it("beginnt nie zweimal hintereinander auf demselben Ton", () => {
    for (let seed = 0; seed < 200; seed++) {
      const { questions } = buildEarRun("weit", {}, seededRng(seed));
      questions.slice(1).forEach((question, i) => {
        expect(question.first).not.toBe(questions[i]!.first);
      });
    }
  });

  const tunes = Object.keys(INTERVALS)
    .filter(isIntervalId)
    .flatMap((id) =>
      (["up", "down"] as const).flatMap((mode) => {
        const title = tuneFor(id, mode);
        return title ? [{ id, mode, title }] : [];
      }),
    );

  it.each(tunes)("$title beginnt mit $id ($mode)", ({ id, mode, title }) => {
    const song = CATALOGUE.find((entry) => entry.title === title);
    const [first, second] = song!.bars
      .flatMap((bar) => bar.notes)
      .flatMap((note) => (note.key === null ? [] : [midi(note.key)]));
    expect(second).toBe(secondTone(first!, id, mode));
  });

  it("rechnet MIDI in Hertz um", () => {
    expect(midiToHz(69)).toBe(440);
    expect(midiToHz(57)).toBe(220);
  });
});
