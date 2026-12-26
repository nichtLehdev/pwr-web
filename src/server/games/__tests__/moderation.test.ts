import { describe, expect, it, jest } from "@jest/globals";
import { moderationEntries, setEntryHidden } from "../moderation";

type Db = Parameters<typeof moderationEntries>[0];
const profile = { nameAdjective: "Kühn", nameNoun: "Bass" };
const at = new Date("2026-12-10T18:00:00+01:00");

describe("moderationEntries", () => {
  it("lists league and boards, hidden ones included, without account data", async () => {
    const best = {
      id: "b1",
      profileId: "secret",
      game: "griffe",
      variant: "trombone",
      score: 9,
      replay: ["secret"],
      hidden: false,
      achievedAt: at,
      profile,
    };
    const db = {
      gameLeagueMember: {
        findMany: jest.fn(async () => [
          {
            id: "l1",
            profileId: "secret",
            groupId: "secret-group",
            tier: 1,
            hidden: true,
            createdAt: at,
            profile,
          },
        ]),
      },
      gameEndlessBest: {
        groupBy: jest.fn(async () => [{ game: "griffe", variant: "trombone" }]),
        findMany: jest.fn(async (args: { where: { hidden: boolean } }) =>
          args.where.hidden ? [{ ...best, id: "b2", hidden: true }] : [best],
        ),
      },
      gameResult: {
        groupBy: jest.fn(async () => [
          { profileId: "secret", _sum: { xp: 40 } },
        ]),
      },
      gameTaskReward: { groupBy: jest.fn(async () => []) },
    } as unknown as Db;

    const entries = await moderationEntries(db, at);
    expect(entries.map((e) => [e.key, e.hidden, e.score])).toEqual([
      ["l1", true, 40],
      ["b2", true, 9],
      ["b1", false, 9],
    ]);
    expect(JSON.stringify(entries)).not.toContain("secret");
  });
});

describe("setEntryHidden", () => {
  it("reports entries that no longer exist", async () => {
    const db = {
      gameLeagueMember: { updateMany: jest.fn(async () => ({ count: 1 })) },
      gameEndlessBest: { updateMany: jest.fn(async () => ({ count: 0 })) },
    } as unknown as Db;
    expect(await setEntryHidden(db, "league", "k", true)).toBe(true);
    expect(await setEntryHidden(db, "board", "k", true)).toBe(false);
  });
});
