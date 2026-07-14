import { describe, expect, it } from "vitest";
import {
  createMockCalendarService,
  DEFAULT_CALENDAR_FIXTURE,
  HoldNotFoundError,
  SlotUnavailableError,
} from "../../index.js";

const referenceDate = new Date("2026-06-29T06:00:00.000Z");

describe("MockCalendarService", () => {
  it("returns exactly two ranked slots when matches exist", () => {
    const calendar = createMockCalendarService({ referenceDate });
    const slots = calendar.getAvailableSlots(
      { date: "tomorrow", window: "morning", rawText: "tomorrow morning" },
      2,
    );

    expect(slots).toHaveLength(2);
    expect(slots.every((slot) => slot.label.includes("IST"))).toBe(true);
  });

  it("returns no slots when empty mode is enabled", () => {
    const calendar = createMockCalendarService({
      referenceDate,
      emptyMode: true,
    });

    expect(
      calendar.getAvailableSlots({ rawText: "tomorrow morning" }, 2),
    ).toEqual([]);
  });

  it("holds and releases slots", () => {
    const calendar = createMockCalendarService({
      fixture: structuredClone(DEFAULT_CALENDAR_FIXTURE),
    });

    const { eventId } = calendar.holdSlot("slot-001", "KYC / Onboarding");
    expect(eventId).toMatch(/^evt_/);

    const heldSlots = calendar.getAvailableSlots({ rawText: "any time" }, 10);
    expect(heldSlots.some((slot) => slot.id === "slot-001")).toBe(false);

    calendar.releaseHold(eventId);

    const releasedSlots = calendar.getAvailableSlots({ rawText: "any time" }, 10);
    expect(releasedSlots.some((slot) => slot.id === "slot-001")).toBe(true);
  });

  it("updates a hold to a new slot", () => {
    const calendar = createMockCalendarService({
      fixture: structuredClone(DEFAULT_CALENDAR_FIXTURE),
    });

    const { eventId } = calendar.holdSlot("slot-001", "KYC / Onboarding");
    calendar.updateHold(eventId, "slot-002");

    expect(() => calendar.holdSlot("slot-001", "Retry hold")).not.toThrow();
    expect(() => calendar.holdSlot("slot-002", "Duplicate hold")).toThrow(
      SlotUnavailableError,
    );
  });

  it("throws when releasing an unknown hold", () => {
    const calendar = createMockCalendarService();
    expect(() => calendar.releaseHold("evt_missing")).toThrow(HoldNotFoundError);
  });

  it("exposes availability windows from the fixture", () => {
    const calendar = createMockCalendarService();
    const windows = calendar.getAvailabilityWindows();

    expect(windows.length).toBeGreaterThan(0);
    expect(windows[0]?.label).toContain("IST");
  });
});
