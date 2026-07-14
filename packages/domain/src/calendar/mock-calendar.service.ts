import { parseISO } from "date-fns";
import type {
  AvailabilityWindow,
  Slot,
  TimePreference,
} from "@voice-agent/shared";
import { IstFormatter } from "./ist-formatter.js";
import { SlotRanker } from "./slot-ranker.js";
import type { CalendarFixture, HeldEvent, RawSlot } from "./types.js";
import { HoldNotFoundError, SlotUnavailableError } from "./errors.js";

export interface MockCalendarOptions {
  emptyMode?: boolean;
  referenceDate?: Date;
}

export class MockCalendarService {
  private readonly heldEvents = new Map<string, HeldEvent>();
  private readonly referenceDate: Date;

  constructor(
    private fixture: CalendarFixture,
    private istFormatter: IstFormatter = new IstFormatter(),
    private ranker: SlotRanker = new SlotRanker(),
    private options: MockCalendarOptions = {},
  ) {
    this.referenceDate = options.referenceDate ?? new Date();
  }

  getAvailableSlots(
    preference: TimePreference,
    limit = 2,
  ): Slot[] {
    if (this.options.emptyMode) {
      return [];
    }

    const available = this.fixture.slots.filter(
      (slot) => slot.available && parseISO(slot.start) > this.referenceDate,
    );    const ranked = this.ranker.rank(
      available,
      preference,
      this.referenceDate,
    );

    return ranked.slice(0, limit).map((slot) => this.toSlot(slot));
  }

  getAvailabilityWindows(): AvailabilityWindow[] {
    return this.fixture.availabilityWindows;
  }

  holdSlot(slotId: string, title: string): { eventId: string } {
    const slot = this.fixture.slots.find((entry) => entry.id === slotId);
    if (!slot?.available) {
      throw new SlotUnavailableError(slotId);
    }

    slot.available = false;
    const eventId = `evt_${crypto.randomUUID().slice(0, 8)}`;
    this.heldEvents.set(eventId, { slotId, title });
    return { eventId };
  }

  releaseHold(eventId: string): void {
    const held = this.heldEvents.get(eventId);
    if (!held) {
      throw new HoldNotFoundError(eventId);
    }

    const slot = this.fixture.slots.find((entry) => entry.id === held.slotId);
    if (slot) {
      slot.available = true;
    }

    this.heldEvents.delete(eventId);
  }

  updateHold(eventId: string, newSlotId: string): void {
    const held = this.heldEvents.get(eventId);
    if (!held) {
      throw new HoldNotFoundError(eventId);
    }

    const currentSlot = this.fixture.slots.find(
      (entry) => entry.id === held.slotId,
    );
    if (currentSlot) {
      currentSlot.available = true;
    }

    const nextSlot = this.fixture.slots.find((entry) => entry.id === newSlotId);
    if (!nextSlot?.available) {
      throw new SlotUnavailableError(newSlotId);
    }

    nextSlot.available = false;
    held.slotId = newSlotId;
  }

  cloneFixture(): CalendarFixture {
    return {
      availabilityWindows: [...this.fixture.availabilityWindows],
      slots: this.fixture.slots.map((slot) => ({ ...slot })),
    };
  }

  private toSlot(slot: RawSlot): Slot {
    return {
      ...slot,
      label: this.istFormatter.formatSlotLabel(slot.start, slot.end),
    };
  }
}
