import {
  addDays,
  differenceInCalendarDays,
  getDay,
  parseISO,
  startOfDay,
} from "date-fns";
import { toZonedTime } from "date-fns-tz";
import type { TimePreference } from "@voice-agent/shared";
import type { RawSlot } from "./types.js";

const IST_TIMEZONE = "Asia/Kolkata";

const WEEKDAY_INDEX: Record<string, number> = {
  sunday: 0,
  monday: 1,
  tuesday: 2,
  wednesday: 3,
  thursday: 4,
  friday: 5,
  saturday: 6,
};

export function resolvePreferenceDate(
  dateStr: string | undefined,
  referenceDate: Date = new Date(),
): Date | null {
  if (!dateStr) {
    return null;
  }

  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return startOfDay(toZonedTime(parseISO(dateStr), IST_TIMEZONE));
  }

  const todayIst = startOfDay(toZonedTime(referenceDate, IST_TIMEZONE));
  const lower = dateStr.toLowerCase();

  if (lower === "today") {
    return todayIst;
  }

  if (lower === "tomorrow") {
    return addDays(todayIst, 1);
  }

  const weekday = WEEKDAY_INDEX[lower];
  if (weekday !== undefined) {
    const currentDay = getDay(todayIst);
    let daysAhead = weekday - currentDay;
    if (daysAhead <= 0) {
      daysAhead += 7;
    }
    return addDays(todayIst, daysAhead);
  }

  return null;
}

export class SlotRanker {
  rank(
    slots: RawSlot[],
    preference: TimePreference,
    referenceDate: Date = new Date(),
  ): RawSlot[] {
    const prefDate = resolvePreferenceDate(preference.date, referenceDate);
    const windowHours = this.windowToHours(preference.window);

    return [...slots].sort((left, right) => {
      const leftScore = this.score(left, prefDate, windowHours);
      const rightScore = this.score(right, prefDate, windowHours);
      return leftScore - rightScore;
    });
  }

  private score(
    slot: RawSlot,
    prefDate: Date | null,
    windowHours: [number, number] | null,
  ): number {
    let score = 0;
    const slotStartIst = toZonedTime(parseISO(slot.start), IST_TIMEZONE);

    if (prefDate) {
      score +=
        Math.abs(differenceInCalendarDays(slotStartIst, prefDate)) * 100;
    }

    if (windowHours) {
      const hour = slotStartIst.getHours();
      if (hour < windowHours[0] || hour >= windowHours[1]) {
        score += 50;
      }
    }

    return score;
  }

  private windowToHours(window?: string): [number, number] | null {
    switch (window) {
      case "morning":
        return [9, 12];
      case "afternoon":
        return [12, 17];
      case "evening":
        return [17, 20];
      default:
        return null;
    }
  }
}
