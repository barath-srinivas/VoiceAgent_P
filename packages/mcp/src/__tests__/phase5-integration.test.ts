import { beforeAll, afterAll, describe, expect, it } from "vitest";
import { loadConfig } from "@voice-agent/config";
import { ConsultationTopic } from "@voice-agent/shared";
import { createMcpAdapters, McpHub } from "../index.js";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

describe.sequential("Phase 5 MCP integration", () => {
  const hub = new McpHub();
  const config = loadConfig({
    env: {
      USE_MOCK_OPENAI: "true",
      USE_MOCK_GOOGLE: "true",
      GOOGLE_PREBOOKINGS_DOC_ID: "test-doc-id",
    },
  });

  beforeAll(async () => {
    await hub.connect(config.mcp, {
      USE_MOCK_GOOGLE: "true",
      USE_MOCK_OPENAI: "true",
    });
  }, 30_000);

  afterAll(async () => {
    await hub.disconnect();
  }, 15_000);

  it("connects calendar, notes, and email MCP servers", async () => {
    const emailTools = await hub.listTools("email");
    expect(emailTools).toContain("create_draft");
    expect(emailTools.some((tool) => tool.includes("send"))).toBe(false);
  });

  it("runs create_hold + append_pre_booking + create_draft via adapters", async () => {
    const adapters = createMcpAdapters(hub, config.advisorEmail);

    const hold = await adapters.calendar.createTentativeHold({
      topic: ConsultationTopic.STATEMENTS_TAX,
      slot: {
        id: "slot-001",
        start: "2026-07-01T04:30:00.000Z",
        end: "2026-07-01T05:00:00.000Z",
        label: "Wednesday, 1 July 2026, 10:00 AM to 10:30 AM IST",
        available: true,
      },
      bookingCode: "NL-A742",
    });

    expect(hold.eventId).toBeTruthy();

    await adapters.notes.appendPreBooking({
      date: "2026-07-01",
      topic: ConsultationTopic.STATEMENTS_TAX,
      slot: "Wednesday, 1 July 2026, 10:00 AM to 10:30 AM IST",
      code: "NL-A742",
      status: "tentative",
    });

    const draft = await adapters.email.createDraft({
      to: "advisor@example.com",
      subject: "New Pre-Booking: NL-A742 — Statements / Tax Docs",
      body: "A new tentative pre-booking was created.",
      bookingCode: "NL-A742",
      draftType: "new_booking",
    });

    expect(draft.draftId).toMatch(/^draft_/);

    const logPath = resolve(process.cwd(), "data/advisor-pre-bookings.log");
    const draftDir = resolve(process.cwd(), "data/email-drafts");
    expect(existsSync(logPath)).toBe(true);
    expect(readFileSync(logPath, "utf8")).toContain("NL-A742");
    expect(existsSync(resolve(draftDir, `${draft.draftId}.json`))).toBe(true);
  });
});
