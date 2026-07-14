import { describe, expect, it } from "vitest";
import { resolvePreferenceDate, SlotRanker } from "../slot-ranker.js";
import type { RawSlot } from "../types.js";

const referenceDate = new Date("2026-06-29T06:00:00.000Z");

const slots: RawSlot[] = [
  {
    id: "slot-001",
    start: "2026-07-01T04:30:00.000Z",
    end: "2026-07-01T05:00:00.000Z",
    available: true,
  },
  {
    id: "slot-004",
    start: "2026-07-03T07:30:00.000Z",
    end: "2026-07-03T08:00:00.000Z",
    available: true,
  },
  {
    id: "slot-003",
    start: "2026-07-03T04:30:00.000Z",
    end: "2026-07-03T05:00:00.000Z",
    available: true,
  },
];

describe("resolvePreferenceDate", () => {
  it("resolves tomorrow from a reference date", () => {
    const resolved = resolvePreferenceDate("tomorrow", referenceDate);
    expect(resolved?.getDate()).toBe(30);
    expect(resolved?.getMonth()).toBe(5);
  });

  it("resolves weekday names to the next occurrence", () => {
    const resolved = resolvePreferenceDate("friday", referenceDate);
    expect(resolved?.getDate()).toBe(3);
    expect(resolved?.getMonth()).toBe(6);
  });
});

describe("SlotRanker", () => {
  const ranker = new SlotRanker();

  it("ranks Friday afternoon slots ahead of other days", () => {
    const ranked = ranker.rank(
      slots,
      { date: "friday", window: "afternoon", rawText: "Friday afternoon" },
      referenceDate,
    );

    expect(ranked[0]?.id).toBe("slot-004");
    expect(ranked[1]?.id).toBe("slot-003");
  });

  it("prefers morning windows when requested", () => {
    const ranked = ranker.rank(
      slots,
      { date: "friday", window: "morning", rawText: "Friday morning" },
      referenceDate,
    );

    expect(ranked[0]?.id).toBe("slot-003");
  });
});
