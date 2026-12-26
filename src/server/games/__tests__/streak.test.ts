import { describe, expect, it } from "@jest/globals";
import { streakOf } from "../streak";

const at = (iso: string) => new Date(iso);

describe("streakOf", () => {
  it("counts days in a row, several rounds a day once", () => {
    const now = at("2026-12-10T18:00:00+01:00");
    expect(
      streakOf(
        [
          at("2026-12-10T08:00:00+01:00"),
          at("2026-12-10T09:00:00+01:00"),
          at("2026-12-09T20:00:00+01:00"),
          at("2026-12-07T20:00:00+01:00"),
        ],
        now,
      ),
    ).toBe(2);
  });

  it("survives until the end of the next day", () => {
    const played = [at("2026-12-09T20:00:00+01:00")];
    expect(streakOf(played, at("2026-12-10T23:30:00+01:00"))).toBe(1);
    expect(streakOf(played, at("2026-12-11T00:30:00+01:00"))).toBe(0);
  });

  it("keeps every day across the clock change", () => {
    const played = [23, 24, 25, 26].map((d) =>
      at(`2026-10-${d}T12:00:00+0${d < 25 ? 2 : 1}:00`),
    );
    expect(streakOf(played, at("2026-10-26T23:30:00+01:00"))).toBe(4);
  });
});
