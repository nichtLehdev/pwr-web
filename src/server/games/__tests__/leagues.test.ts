import { describe, expect, it, jest } from "@jest/globals";
import { ensureLeagueMembership } from "../leagues";

function fakeDb(inRankings: boolean) {
  const createMany = jest.fn(async () => ({ count: 1 }));
  const db = {
    gameLeagueMember: {
      findMany: jest.fn(async () => []),
      findUnique: jest.fn(async () => null),
      groupBy: jest.fn(async () => []),
      createMany,
    },
    gameProfile: { findUnique: jest.fn(async () => ({ tier: 0, inRankings })) },
  };
  return {
    db: db as unknown as Parameters<typeof ensureLeagueMembership>[0],
    createMany,
  };
}

describe("ensureLeagueMembership", () => {
  it("lets profiles into a league group", async () => {
    const { db, createMany } = fakeDb(true);
    await ensureLeagueMembership(db, "p");
    expect(createMany).toHaveBeenCalledTimes(1);
  });

  it("leaves switched-off profiles out", async () => {
    const { db, createMany } = fakeDb(false);
    await ensureLeagueMembership(db, "p");
    expect(createMany).not.toHaveBeenCalled();
  });
});
