import { readFileSync } from "node:fs";
import { isAbsolute, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { MockCalendarService } from "./calendar/mock-calendar.service.js";
import { alignFixtureToPresent } from "./calendar/fixture-aligner.js";
import type { CalendarFixture } from "./calendar/types.js";
import defaultFixture from "./calendar/fixtures/default-slots.json" with {
  type: "json",
};

const packageRoot = join(fileURLToPath(import.meta.url), "..");

export function loadCalendarFixture(fixturePath?: string): CalendarFixture {
  if (!fixturePath) {
    return structuredClone(defaultFixture) as CalendarFixture;
  }

  const resolvedPath = isAbsolute(fixturePath)
    ? fixturePath
    : resolve(process.cwd(), fixturePath);

  try {
    const raw = readFileSync(resolvedPath, "utf8");
    return JSON.parse(raw) as CalendarFixture;
  } catch {
    const bundledPath = join(
      packageRoot,
      "calendar/fixtures/default-slots.json",
    );
    const raw = readFileSync(bundledPath, "utf8");
    return JSON.parse(raw) as CalendarFixture;
  }
}

export function createMockCalendarService(options?: {
  fixturePath?: string;
  emptyMode?: boolean;
  fixture?: CalendarFixture;
  referenceDate?: Date;
  alignFixture?: boolean;
}): MockCalendarService {
  const referenceDate = options?.referenceDate ?? new Date();
  const alignFixture = options?.alignFixture !== false;
  const baseFixture =
    options?.fixture ?? loadCalendarFixture(options?.fixturePath);
  const fixture = alignFixture
    ? alignFixtureToPresent(baseFixture, referenceDate)
    : baseFixture;

  return new MockCalendarService(fixture, undefined, undefined, {
    emptyMode: options?.emptyMode ?? false,
    referenceDate,
  });
}

export { MockCalendarService } from "./calendar/mock-calendar.service.js";
export { IstFormatter } from "./calendar/ist-formatter.js";
export { SlotRanker, resolvePreferenceDate } from "./calendar/slot-ranker.js";
export { alignFixtureToPresent } from "./calendar/fixture-aligner.js";
export {
  SlotUnavailableError,
  HoldNotFoundError,
} from "./calendar/errors.js";
export type { CalendarFixture, RawSlot, HeldEvent } from "./calendar/types.js";
export { defaultFixture as DEFAULT_CALENDAR_FIXTURE };

export { BookingCodeGenerator } from "./booking/booking-code.generator.js";
export {
  InMemoryBookingRepository,
  BookingNotFoundError,
  type BookingRepository,
} from "./booking/booking.repository.js";
export { BookingOrchestrator } from "./booking/orchestrator.js";
export { BookingService } from "./booking/booking.service.js";
export { BookingCodeExhaustedError } from "./booking/errors.js";
export {
  createMockBookingOrchestrator,
  MockBookingCalendarPort,
  FileBookingNotesPort,
  FileBookingEmailPort,
  type CreateMockBookingOrchestratorOptions,
} from "./booking/create-mock-orchestrator.js";
export type {
  BookingResult,
  WaitlistResult,
  BookingCalendarPort,
  BookingNotesPort,
  BookingEmailPort,
  AdvisorDraftInput,
} from "./booking/types.js";
export { PreparationContentService } from "./content/preparation-content.service.js";
export { EDUCATIONAL_LINKS } from "./content/educational-links.js";
export { SecureLinkService } from "./secure-link/secure-link.service.js";
