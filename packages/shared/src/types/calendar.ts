export interface Slot {
  id: string;
  start: string;
  end: string;
  label: string;
  available: boolean;
}

export interface AvailabilityWindow {
  dayOfWeek: string;
  startTime: string;
  endTime: string;
  label: string;
}
