import { describe, expect, it, jest } from "@jest/globals";
import { playerCard } from "../player-card";

const NOW = new Date("2026-12-10T18:00:00+01:00");

type Row = Record<string, unknown> | null;

function fakeDb({
  best = null,
  member = null,
  sameGroup = null,
}: {
  best?: Row;
  member?: Row;
  sameGroup?: Row;
}) {
  const db = {
    gameEndlessBest: {
      findFirst: jest.fn(async () => best),
      findMany: jest.fn(async () => [
        {
          id: "secret-best",
          profileId: "secret-profile",
          game: "choraele",
          variant: "auswahl",
          score: 350,
        },
      ]),
    },
    gameLeagueMember: {
      findFirst: jest
        .fn<() => Promise<Row>>()
        .mockResolvedValueOnce(member)
        .mockResolvedValueOnce(sameGroup),
      findUnique: jest.fn(async () => ({ tier: 2 })),
    },
    gameProfile: {
      findUnique: jest.fn(async () => ({
        id: "secret-profile",
        userId: "secret-user",
        nameAdjective: "Kühn",
        nameNoun: "Bass",
        color: "blau",
        tier: 1,
        instruments: ["tuba"],
      })),
    },
    gameResult: { findMany: jest.fn(async () => [{ createdAt: NOW }]) },
  };
  return db as unknown as Parameters<typeof playerCard>[0];
}

const member = { profileId: "secret-profile", groupId: "g", weekStart: NOW };

describe("playerCard", () => {
  it("shows only what is meant to be public", async () => {
    const db = fakeDb({ best: { profileId: "secret-profile" } });
    const card = await playerCard(db, "viewer", "board", "key", NOW);
    expect(card).toEqual({
      name: "Kühner Bass",
      color: "blau",
      tier: 2,
      streak: 1,
      bests: [{ game: "choraele", variant: "auswahl", score: 350 }],
    });
    expect(JSON.stringify(card)).not.toMatch(/secret|tuba/);
  });

  it("opens league entries only for the same group", async () => {
    const inside = fakeDb({ member, sameGroup: { id: "mine" } });
    const outside = fakeDb({ member });
    expect(
      await playerCard(inside, "viewer", "league", "key", NOW),
    ).not.toBeNull();
    expect(
      await playerCard(outside, "viewer", "league", "key", NOW),
    ).toBeNull();
  });

  it("finds nothing behind hidden or unknown entries", async () => {
    expect(
      await playerCard(fakeDb({}), "viewer", "board", "key", NOW),
    ).toBeNull();
    expect(
      await playerCard(fakeDb({}), "viewer", "league", "key", NOW),
    ).toBeNull();
  });
});
