import {
  addDays,
  differenceInCalendarDays,
  parseISO,
  startOfDay,
} from "date-fns";
import { toZonedTime } from "date-fns-tz";
import type { CalendarFixture } from "./types.js";

const IST_TIMEZONE = "Asia/Kolkata";

/** Shift fixture slot dates forward so offerings stay in the future relative to now. */
export function alignFixtureToPresent(
  fixture: CalendarFixture,
  referenceDate: Date = new Date(),
): CalendarFixture {
  if (fixture.slots.length === 0) {
    return fixture;
  }

  const refIst = toZonedTime(referenceDate, IST_TIMEZONE);
  const targetDay = addDays(startOfDay(refIst), 1);

  const earliestStart = fixture.slots.reduce((min, slot) => {
    const start = parseISO(slot.start);
    return start < min ? start : min;
  }, parseISO(fixture.slots[0]!.start));

  const earliestIst = startOfDay(toZonedTime(earliestStart, IST_TIMEZONE));
  const daysToAdd = Math.max(
    0,
    differenceInCalendarDays(targetDay, earliestIst),
  );

  const shifted =
    daysToAdd === 0
      ? fixture
      : {
          ...fixture,
          slots: fixture.slots.map((slot) => ({
            ...slot,
            start: addDays(parseISO(slot.start), daysToAdd).toISOString(),
            end: addDays(parseISO(slot.end), daysToAdd).toISOString(),
          })),
        };

  return {
    ...shifted,
    slots: shifted.slots.filter((slot) => parseISO(slot.start) > referenceDate),
  };
}
