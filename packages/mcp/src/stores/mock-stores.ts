import { mkdirSync, appendFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

export type PreBookingStatus =
  | "tentative"
  | "waitlist"
  | "cancelled"
  | "rescheduled";

export type PreBookingEntry = {
  documentName: "Advisor Pre-Bookings";
  date: string;
  topic: string;
  slot: string;
  code: string;
  status: PreBookingStatus;
};

export function formatPreBookingLine(entry: PreBookingEntry): string {
  return JSON.stringify({
    date: entry.date,
    topic: entry.topic,
    slot: entry.slot,
    code: entry.code,
    status: entry.status,
    ts: new Date().toISOString(),
  });
}

export class FilePreBookingStore {
  constructor(private logPath = resolve(process.cwd(), "data/advisor-pre-bookings.log")) {
    mkdirSync(resolve(this.logPath, ".."), { recursive: true });
  }

  append(entry: PreBookingEntry): void {
    appendFileSync(this.logPath, `${formatPreBookingLine(entry)}\n`, "utf8");
  }
}

export type EmailDraftInput = {
  to: string;
  subject: string;
  body: string;
  bookingCode: string;
  draftType: "new_booking" | "reschedule" | "cancel" | "waitlist";
};

export class FileEmailDraftStore {
  constructor(private dir = resolve(process.cwd(), "data/email-drafts")) {
    mkdirSync(this.dir, { recursive: true });
  }

  create(input: EmailDraftInput): { draftId: string } {
    const draftId = `draft_${crypto.randomUUID()}`;
    writeFileSync(
      join(this.dir, `${draftId}.json`),
      JSON.stringify(
        {
          draftId,
          ...input,
          status: "pending_approval",
          createdAt: new Date().toISOString(),
        },
        null,
        2,
      ),
      "utf8",
    );
    return { draftId };
  }
}
