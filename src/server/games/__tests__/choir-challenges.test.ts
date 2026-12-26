import { describe, expect, it, jest } from "@jest/globals";
import { joinChallenge, recordPractice, viewOf } from "../choir-challenges";

type Db = Parameters<typeof viewOf>[0];
const NOW = new Date("2026-12-30T12:00:00+01:00");
const END = new Date("2027-01-04T00:00:00+01:00");

const row = {
  id: "c",
  code: "ABC234",
  name: "Chor",
  ownerId: "owner-secret",
  goalXp: 1000,
  chorales: ["wh-1", "wh-2"],
  startsAt: new Date("2026-12-28T00:00:00+01:00"),
  endsAt: END,
  members: [
    { profileId: "me", practised: ["wh-1"] },
    { profileId: "other-secret", practised: ["wh-1", "wh-2"] },
  ],
};

describe("viewOf", () => {
  const db = {
    gameResult: {
      groupBy: jest.fn(async () => [
        { profileId: "me", _sum: { xp: 40 } },
        { profileId: "other-secret", _sum: { xp: 60 } },
      ]),
    },
    gameTaskReward: {
      groupBy: jest.fn(async () => [{ profileId: "me", _sum: { xp: 20 } }]),
    },
  } as unknown as Db;

  it("zeigt nur die Summe und den eigenen Anteil", async () => {
    const view = await viewOf(db, row, { userId: "u", profileId: "me" }, NOW);
    expect(view).toMatchObject({ xp: 120, myXp: 60, members: 2, joined: true });
    expect(view.chorales).toEqual([
      { id: "wh-1", known: 2, knownByMe: true },
      { id: "wh-2", known: 1, knownByMe: false },
    ]);
    expect(JSON.stringify(view)).not.toContain("secret");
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

describe("recordPractice", () => {
  const db = (endsAt: Date) => {
    const update = jest.fn<(args: unknown) => Promise<object>>(
      async () => ({}),
    );
    return {
      update,
      db: {
        gameChoirMember: {
          findUnique: jest.fn(async () => ({
            id: "m",
            practised: ["wh-1"],
            challenge: { chorales: ["wh-1", "wh-2"], endsAt },
          })),
          update,
        },
      } as unknown as Db,
    };
  };

  it("nimmt nur Choräle der Challenge dazu", async () => {
    const fake = db(END);
    await recordPractice(fake.db, "me", "c", ["wh-2", "wh-99"], NOW);
    expect(fake.update).toHaveBeenCalledWith({
      where: { id: "m" },
      data: { practised: ["wh-1", "wh-2"] },
    });
  });

  it("zählt nach dem Ende nicht mehr", async () => {
    const fake = db(NOW);
    const result = await recordPractice(fake.db, "me", "c", ["wh-2"], NOW);
    expect(result).toEqual({ counted: false });
    expect(fake.update).not.toHaveBeenCalled();
  });
});
