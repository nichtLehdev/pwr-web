import { describe, expect, it, jest } from "@jest/globals";
import { joinChallenge, viewOf } from "../choir-challenges";

type Db = Parameters<typeof viewOf>[0];
const NOW = new Date("2026-12-30T12:00:00+01:00");
const END = new Date("2027-01-04T00:00:00+01:00");

const member = (profileId: string, nameNoun: string, inRankings = true) => ({
  id: `row-${nameNoun}`,
  profileId,
  profile: { nameAdjective: "kuehn", nameNoun, color: "gold", inRankings },
});

const row = {
  id: "c",
  code: "ABC234",
  name: "Chor",
  ownerId: "owner-secret",
  startsAt: new Date("2026-12-28T00:00:00+01:00"),
  endsAt: END,
  members: [
    member("me", "a"),
    member("first-secret", "b"),
    member("tied-secret", "c"),
    member("hidden-secret", "versteckt", false),
  ],
};

describe("viewOf", () => {
  const db = {
    gameResult: {
      groupBy: jest.fn(async () => [
        { profileId: "me", _sum: { xp: 40 } },
        { profileId: "first-secret", _sum: { xp: 90 } },
        { profileId: "tied-secret", _sum: { xp: 60 } },
        { profileId: "hidden-secret", _sum: { xp: 500 } },
      ]),
    },
    gameTaskReward: {
      groupBy: jest.fn(async () => [{ profileId: "me", _sum: { xp: 20 } }]),
    },
  } as unknown as Db;

  it("ordnet nach XP, mit gleichem Platz bei Gleichstand", async () => {
    const view = await viewOf(db, row, { userId: "u", profileId: "me" }, NOW);
    expect(view.table?.map((p) => [p.key, p.xp, p.place, p.isMe])).toEqual([
      ["row-b", 90, 1, false],
      ["row-a", 60, 2, true],
      ["row-c", 60, 2, false],
    ]);
    expect(view).toMatchObject({ myXp: 60, members: 4, joined: true });
    expect(JSON.stringify(view)).not.toMatch(/secret|versteckt|500/);
  });

  it("zeigt ausgeblendeten Profilen nur ihnen selbst ihre XP", async () => {
    const viewer = { userId: "u", profileId: "hidden-secret" };
    const view = await viewOf(db, row, viewer, NOW);
    expect(view.myXp).toBe(500);
    expect(view.table).toHaveLength(3);
    expect(view.table?.some((p) => p.isMe)).toBe(false);
  });

  it("zeigt die Tabelle erst nach dem Mitmachen", async () => {
    for (const profileId of ["stranger", null]) {
      const viewer = { userId: "owner-secret", profileId };
      const view = await viewOf(db, row, viewer, NOW);
      expect(view).toMatchObject({ table: null, myXp: 0, joined: false });
    }
  });
});

describe("joinChallenge", () => {
  const db = (found: unknown, others = 0) => {
    const createMany = jest.fn(async () => ({ count: 1 }));
    return {
      createMany,
      db: {
        gameChoirChallenge: { findUnique: jest.fn(async () => found) },
        gameChoirMember: { count: jest.fn(async () => others), createMany },
      } as unknown as Db,
    };
  };
  const open = { id: "c", endsAt: END, _count: { members: 3 } };

  it("nimmt auf, solange sie läuft", async () => {
    const fake = db(open);
    await joinChallenge(fake.db, "me", "ABC234", NOW);
    expect(fake.createMany).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["unbekannt", null, 0],
    ["vorbei", { ...open, endsAt: NOW }, 0],
    ["voll", { ...open, _count: { members: 200 } }, 0],
    ["zu viele andere", open, 5],
  ])("lehnt ab: %s", async (_label, found, others) => {
    const fake = db(found, others);
    await expect(joinChallenge(fake.db, "me", "ABC234", NOW)).rejects.toThrow();
    expect(fake.createMany).not.toHaveBeenCalled();
  });
});
