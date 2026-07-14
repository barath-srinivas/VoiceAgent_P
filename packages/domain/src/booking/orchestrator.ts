import { BookingStatus } from "@voice-agent/shared";
import type { BookingRecord, Slot } from "@voice-agent/shared";
import type { BookingCodeGenerator } from "./booking-code.generator.js";
import {
  BookingNotFoundError,
  type BookingRepository,
} from "./booking.repository.js";
import type { SecureLinkService } from "../secure-link/secure-link.service.js";
import type {
  BookingCalendarPort,
  BookingEmailPort,
  BookingNotesPort,
  BookingResult,
  CallSession,
  OrchestratorLogger,
  WaitlistResult,
} from "./types.js";

const defaultLogger: OrchestratorLogger = {
  warn(message, meta) {
    console.warn(message, meta ?? "");
  },
};

export class BookingOrchestrator {
  constructor(
    private codeGenerator: BookingCodeGenerator,
    private calendar: BookingCalendarPort,
    private notes: BookingNotesPort,
    private email: BookingEmailPort,
    private secureLink: SecureLinkService,
    private repo: BookingRepository,
    private logger: OrchestratorLogger = defaultLogger,
  ) {}

  getRepository(): BookingRepository {
    return this.repo;
  }

  findBooking(code: string): BookingRecord | null {
    return this.repo.findByCode(code);
  }

  async executeConfirm(session: CallSession): Promise<BookingResult> {
    if (!session.topic || !session.selectedSlot) {
      throw new Error("Cannot confirm booking without topic and selected slot");
    }

    const code = this.codeGenerator.generate();

    const { eventId } = await this.calendar.createTentativeHold({
      topic: session.topic,
      slot: session.selectedSlot,
      bookingCode: code,
    });

    await this.notes.appendPreBooking({
      date: new Date().toISOString().slice(0, 10),
      topic: session.topic,
      slot: session.selectedSlot.label,
      code,
      status: "tentative",
    });

    let draftId: string | null = null;
    try {
      ({ draftId } = await this.email.createAdvisorDraft({
        bookingCode: code,
        topic: session.topic,
        slot: session.selectedSlot.label,
        type: "new_booking",
      }));
    } catch (err) {
      this.logger.warn("email_draft_failed", { code, err });
    }

    const { token, url } = this.secureLink.create(code);

    const record: BookingRecord = {
      bookingCode: code,
      sessionId: session.sessionId,
      topic: session.topic,
      slot: session.selectedSlot,
      timePreference: session.timePreference,
      status: BookingStatus.TENTATIVE,
      calendarEventId: eventId,
      secureLinkToken: token,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.repo.save(record);

    return { bookingCode: code, secureLinkUrl: url, eventId, draftId };
  }

  async executeWaitlist(session: CallSession): Promise<WaitlistResult> {
    if (!session.topic || !session.timePreference) {
      throw new Error("Cannot waitlist without topic and time preference");
    }

    const code = this.codeGenerator.generate();
    const preferenceLabel =
      session.timePreference.rawText ??
      [session.timePreference.date, session.timePreference.window]
        .filter(Boolean)
        .join(" ");

    const { eventId } = await this.calendar.createWaitlistHold({
      topic: session.topic,
      preference: session.timePreference,
      bookingCode: code,
    });

    await this.notes.appendPreBooking({
      date: new Date().toISOString().slice(0, 10),
      topic: session.topic,
      slot: "waitlist",
      code,
      status: "waitlist",
    });

    let draftId: string | null = null;
    try {
      ({ draftId } = await this.email.createAdvisorDraft({
        bookingCode: code,
        topic: session.topic,
        slot: preferenceLabel,
        type: "waitlist",
      }));
    } catch (err) {
      this.logger.warn("email_draft_failed", { code, err });
    }

    const { token, url } = this.secureLink.create(code);

    const record: BookingRecord = {
      bookingCode: code,
      sessionId: session.sessionId,
      topic: session.topic,
      slot: null,
      timePreference: session.timePreference,
      status: BookingStatus.WAITLIST,
      calendarEventId: eventId,
      secureLinkToken: token,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.repo.save(record);

    return { bookingCode: code, secureLinkUrl: url, eventId, draftId };
  }

  async reschedule(code: string, newSlot: Slot): Promise<BookingRecord> {
    const booking = this.repo.findByCode(code);
    if (!booking) {
      throw new BookingNotFoundError(code);
    }

    if (!booking.calendarEventId) {
      throw new Error(`Booking ${code} has no calendar event to reschedule`);
    }

    await this.calendar.updateHold(booking.calendarEventId, newSlot);
    await this.notes.updatePreBooking(code, {
      slot: newSlot.label,
      status: "rescheduled",
    });

    try {
      await this.email.createAdvisorDraft({
        bookingCode: code,
        topic: booking.topic,
        slot: newSlot.label,
        type: "reschedule",
      });
    } catch (err) {
      this.logger.warn("email_draft_failed", { code, err });
    }

    this.repo.update(code, {
      slot: newSlot,
      status: BookingStatus.RESCHEDULED,
    });

    return this.repo.findByCode(code)!;
  }

  async cancel(code: string): Promise<BookingRecord> {
    const booking = this.repo.findByCode(code);
    if (!booking) {
      throw new BookingNotFoundError(code);
    }

    if (booking.calendarEventId) {
      await this.calendar.releaseHold(booking.calendarEventId);
    }

    await this.notes.updatePreBooking(code, { status: "cancelled" });

    try {
      await this.email.createAdvisorDraft({
        bookingCode: code,
        topic: booking.topic,
        slot: booking.slot?.label ?? "cancelled",
        type: "cancel",
      });
    } catch (err) {
      this.logger.warn("email_draft_failed", { code, err });
    }

    this.repo.update(code, { status: BookingStatus.CANCELLED });

    return this.repo.findByCode(code)!;
  }
}
