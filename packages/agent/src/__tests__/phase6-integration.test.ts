import { beforeAll, afterAll, describe, expect, it } from "vitest";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { loadConfig } from "@voice-agent/config";
import {
  ConversationState,
} from "@voice-agent/shared";
import { createDialogueManager } from "@voice-agent/agent";
import {
  createBookingOrchestratorFromMcp,
  McpHub,
} from "@voice-agent/mcp";

describe.sequential("Phase 6 booking orchestration", () => {
  const hub = new McpHub();
  const config = loadConfig({
    env: {
      USE_MOCK_OPENAI: "true",
      USE_MOCK_GOOGLE: "true",
      GOOGLE_PREBOOKINGS_DOC_ID: "test-doc-id",
      BOOKING_CODE_PREFIX: "NL",
      SECURE_LINK_BASE_URL: "https://portal.example.com/complete",
      LINK_SECRET: "phase6-test-secret",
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

  it("runs confirm pipeline: calendar hold, notes log, email draft, secure link", async () => {
    const orchestrator = createBookingOrchestratorFromMcp(hub, config, {
      linkSecret: "phase6-test-secret",
    });
    const dm = createDialogueManager({
      useConfig: false,
      orchestrator,
    });

    let { session, response } = await dm.startSession();
    await dm.processTurn(session.sessionId, "yes");
    await dm.processTurn(session.sessionId, "3");
    await dm.processTurn(session.sessionId, "tomorrow morning");
    await dm.processTurn(session.sessionId, "1");
    ({ session, response } = await dm.processTurn(session.sessionId, "yes"));

    expect(session.state).toBe(ConversationState.HANDOFF);
    expect(session.bookingCode).toMatch(/^NL-[A-Z2-9]{4}$/);
    expect(session.secureLinkUrl).toContain("portal.example.com/complete/");
    expect(session.secureLinkUrl).toContain(`code=${session.bookingCode}`);
    expect(session.calendarEventId).toBeTruthy();
    expect(response.text).toContain("dash");
    expect(response.text).toContain("tentative booking is confirmed");

    const logPath = resolve(process.cwd(), "data/advisor-pre-bookings.log");
    const logContent = readFileSync(logPath, "utf8");
    expect(logContent).toContain(session.bookingCode);

    const draftDir = resolve(process.cwd(), "data/email-drafts");
    expect(existsSync(draftDir)).toBe(true);
    const draftContents = readdirSync(draftDir)
      .filter((name) => name.endsWith(".json"))
      .map((name) => readFileSync(resolve(draftDir, name), "utf8"))
      .join("\n");
    expect(draftContents).toContain(session.bookingCode);
    expect(draftContents).toContain("pending_approval");
  });

  it("continues handoff when email draft creation fails", async () => {
    const failingOrchestrator = createBookingOrchestratorFromMcp(hub, config, {
      linkSecret: "phase6-test-secret",
    });

    const email = (
      failingOrchestrator as unknown as {
        email: { createAdvisorDraft: () => Promise<unknown> };
      }
    ).email;
    email.createAdvisorDraft = async () => {
      throw new Error("simulated email failure");
    };

    const dm = createDialogueManager({
      useConfig: false,
      orchestrator: failingOrchestrator,
    });

    let { session } = await dm.startSession();
    await dm.processTurn(session.sessionId, "yes");
    await dm.processTurn(session.sessionId, "1");
    await dm.processTurn(session.sessionId, "Friday afternoon");
    await dm.processTurn(session.sessionId, "1");
    ({ session } = await dm.processTurn(session.sessionId, "yes"));

    expect(session.state).toBe(ConversationState.HANDOFF);
    expect(session.bookingCode).toMatch(/^NL-[A-Z2-9]{4}$/);
    expect(session.secureLinkUrl).toContain(session.bookingCode!);
  });
});
