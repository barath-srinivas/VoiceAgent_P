import { BookingCodeExhaustedError } from "./errors.js";
import type { BookingRepository } from "./booking.repository.js";

const SAFE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export class BookingCodeGenerator {
  constructor(
    private prefix: string,
    private repo: BookingRepository,
  ) {}

  generate(): string {
    for (let attempt = 0; attempt < 10; attempt++) {
      const suffix = Array.from({ length: 4 }, () =>
        SAFE_CHARS[Math.floor(Math.random() * SAFE_CHARS.length)],
      ).join("");
      const code = `${this.prefix}-${suffix.charAt(0)}${suffix.slice(1)}`;
      if (!this.repo.existsByCode(code)) {
        return code;
      }
    }

    throw new BookingCodeExhaustedError();
  }
}
