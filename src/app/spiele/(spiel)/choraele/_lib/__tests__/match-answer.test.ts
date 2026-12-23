import { describe, expect, it } from "@jest/globals";
import { CATALOGUE } from "../catalogue";
import { matchAnswer, parseHymnalNumber } from "../match-answer";
import type { Chorale } from "../types";

const byId = (id: string): Chorale => CATALOGUE.find((s) => s.id === id)!;
const check = (text: string, id: string, bars = 2) =>
  matchAnswer(text, byId(id), CATALOGUE, bars);

describe("parseHymnalNumber", () => {
  it.each([
    ["147", 147],
    ["EG 147", 147],
    ["eg147", 147],
    ["Nr. 24", 24],
    ["Lied 24", null],
    ["", null],
  ])("%s", (text, expected) => {
    expect(parseHymnalNumber(text)).toBe(expected);
  });
});

describe("matchAnswer", () => {
  it("nimmt Nummer oder Name", () => {
    expect(check("EG 1", "eg-1")).toMatchObject({
      kind: "right",
      by: "number",
    });
    expect(check("macht hoch die tuer", "eg-1")).toMatchObject({
      kind: "right",
      by: "name",
    });
    expect(check("2", "eg-1").kind).toBe("wrong");
  });

  it("verzeiht Tippfehler, Kurzformen und längere Anfänge", () => {
    expect(check("Wachet auf", "eg-147").kind).toBe("right");
    expect(check("Stile Nacht", "eg-46").kind).toBe("right");
    expect(check("Es ist ein Ros entsprugen", "eg-30").kind).toBe("right");
    expect(check("Tochter Zion freue dich, jauchze laut", "eg-13").kind).toBe(
      "right",
    );
  });

  it("weist Falsches und zu Kurzes ab", () => {
    expect(check("Stille Nacht", "eg-44").kind).toBe("wrong");
    expect(check("O", "eg-44").kind).toBe("wrong");
    expect(check("Vom", "eg-24").kind).toBe("wrong");
  });

  it("fragt bei mehrdeutigem Anfang nach", () => {
    expect(check("Vom Himmel hoch", "eg-24").kind).toBe("ambiguous");
    expect(check("Vom Himmel hoch", "wh-31").kind).toBe("ambiguous");
  });

  it("nimmt Lieder auf dieselbe Melodie", () => {
    expect(check("529", "eg-85").kind).toBe("right");
    expect(check("Ich bin ein Gast auf Erden", "eg-85").kind).toBe("right");
  });

  it("nimmt bei gleichem Anfang beide Lieder", () => {
    expect(check("39", "eg-29")).toMatchObject({
      kind: "right",
      song: { id: "eg-39" },
    });
  });

  it.each(CATALOGUE.map((s) => [s.title, s.id] as const))(
    "erkennt den vollen Titel: %s",
    (title, id) => {
      expect(check(title, id)).toMatchObject({ kind: "right", song: { id } });
    },
  );

  it("verwechselt keine zwei Titel", () => {
    for (const song of CATALOGUE) {
      const confused = CATALOGUE.filter(
        (other) =>
          other.id !== song.id &&
          check(other.title, song.id, 99).kind !== "wrong",
      ).map((other) => other.title);
      expect({ song: song.title, confused }).toEqual({
        song: song.title,
        confused: [],
      });
    }
  });
});
