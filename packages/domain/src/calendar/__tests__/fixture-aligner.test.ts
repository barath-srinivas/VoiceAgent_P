import { describe, expect, it } from "vitest";
import { parseISO } from "date-fns";
import { alignFixtureToPresent } from "../fixture-aligner.js";
import { DEFAULT_CALENDAR_FIXTURE } from "../../index.js";

describe("alignFixtureToPresent", () => {
  it("shifts stale fixture dates into the future", () => {
    const referenceDate = new Date("2026-07-06T07:00:00.000Z");
    const aligned = alignFixtureToPresent(
      structuredClone(DEFAULT_CALENDAR_FIXTURE),
      referenceDate,
    );

    expect(aligned.slots.length).toBeGreaterThan(0);
    for (const slot of aligned.slots) {
      expect(parseISO(slot.start).getTime()).toBeGreaterThan(
        referenceDate.getTime(),
      );
    }

    const labels = aligned.slots.map((slot) => slot.start);
    expect(labels.some((start) => start.includes("2026-07-07"))).toBe(true);
  });

  it("keeps fixture unchanged when slots are already future", () => {
    const referenceDate = new Date("2026-06-29T06:00:00.000Z");
    const fixture = structuredClone(DEFAULT_CALENDAR_FIXTURE);
    const aligned = alignFixtureToPresent(fixture, referenceDate);

    expect(aligned.slots[0]?.start).toBe(fixture.slots[0]?.start);
  });
});
