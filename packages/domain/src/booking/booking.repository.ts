import type { BookingRecord } from "@voice-agent/shared";

export interface BookingRepository {
  existsByCode(code: string): boolean;
  findByCode(code: string): BookingRecord | null;
  save(record: BookingRecord): void;
  update(code: string, patch: Partial<BookingRecord>): void;
}

export class BookingNotFoundError extends Error {
  constructor(code: string) {
    super(`Booking not found: ${code}`);
    this.name = "BookingNotFoundError";
  }
}

export class InMemoryBookingRepository implements BookingRepository {
  private records = new Map<string, BookingRecord>();

  existsByCode(code: string): boolean {
    return this.records.has(code);
  }

  findByCode(code: string): BookingRecord | null {
    return this.records.get(code) ?? null;
  }

  save(record: BookingRecord): void {
    this.records.set(record.bookingCode, record);
  }

  update(code: string, patch: Partial<BookingRecord>): void {
    const existing = this.records.get(code);
    if (!existing) {
      throw new BookingNotFoundError(code);
    }

    this.records.set(code, {
      ...existing,
      ...patch,
      bookingCode: existing.bookingCode,
      updatedAt: new Date().toISOString(),
    });
  }
}
