import type { AvailabilityWindow } from "@voice-agent/shared";

export interface RawSlot {
  id: string;
  start: string;
  end: string;
  available: boolean;
}

export interface CalendarFixture {
  slots: RawSlot[];
  availabilityWindows: AvailabilityWindow[];
}

export interface HeldEvent {
  slotId: string;
  title: string;
}
