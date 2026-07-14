import type { BookingStatus } from "../enums/booking-status.js";
import type { ConsultationTopic } from "../enums/consultation-topic.js";
import type { Slot } from "./calendar.js";
import type { TimePreference } from "./session.js";

export interface BookingRecord {
  bookingCode: string;
  sessionId: string;
  topic: ConsultationTopic;
  slot: Slot | null;
  timePreference: TimePreference | null;
  status: BookingStatus;
  calendarEventId: string | null;
  secureLinkToken: string | null;
  createdAt: string;
  updatedAt: string;
}
