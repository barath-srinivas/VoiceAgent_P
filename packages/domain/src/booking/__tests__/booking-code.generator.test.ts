import { describe, expect, it, vi } from "vitest";
import { BookingCodeGenerator } from "../booking-code.generator.js";
import { InMemoryBookingRepository } from "../booking.repository.js";
import { BookingCodeExhaustedError } from "../errors.js";

describe("BookingCodeGenerator", () => {
  it("generates codes with the configured prefix", () => {
    const repo = new InMemoryBookingRepository();
    const generator = new BookingCodeGenerator("NL", repo);

    const code = generator.generate();

    expect(code).toMatch(/^NL-[A-Z2-9]{4}$/);
    expect(code).not.toMatch(/[O0I1]/);
  });

  it("throws when unique codes are exhausted", () => {
    const repo = new InMemoryBookingRepository();
    const generator = new BookingCodeGenerator("NL", repo);
    const existsSpy = vi.spyOn(repo, "existsByCode").mockReturnValue(true);

    expect(() => generator.generate()).toThrow(BookingCodeExhaustedError);
    existsSpy.mockRestore();
  });
});
