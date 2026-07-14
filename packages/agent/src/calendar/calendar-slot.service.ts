import type {
  AvailabilityWindow,
  Slot,
  TimePreference,
} from "@voice-agent/shared";

export interface CalendarSlotService {
  getAvailableSlots(preference: TimePreference, limit?: number): Slot[];
  getAvailabilityWindows(): AvailabilityWindow[];
}
