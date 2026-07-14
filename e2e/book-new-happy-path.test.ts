import { describe, expect, it } from "vitest";
import { ConversationState, ConsultationTopic } from "@voice-agent/shared";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createE2eDialogueManager } from "./helpers.js";

describe("e2e book-new happy path", () => {
  it("completes booking with orchestration side effects", async () => {
    const dm = createE2eDialogueManager();
    let { session, response } = await dm.startSession();
    expect(session.state).toBe(ConversationState.DISCLAIMER);

    ({ session, response } = await dm.processTurn(session.sessionId, "yes"));
    expect(session.state).toBe(ConversationState.TOPIC);

    ({ session } = await dm.processTurn(session.sessionId, "3"));
    expect(session.topic).toBe(ConsultationTopic.STATEMENTS_TAX);

    ({ session } = await dm.processTurn(session.sessionId, "tomorrow morning"));
    expect(session.state).toBe(ConversationState.OFFER_SLOTS);
    expect(session.offeredSlots).toHaveLength(2);

    ({ session } = await dm.processTurn(session.sessionId, "1"));
    expect(session.state).toBe(ConversationState.CONFIRM);

    ({ session, response } = await dm.processTurn(session.sessionId, "yes"));
    expect(session.state).toBe(ConversationState.HANDOFF);
    expect(session.bookingCode).toMatch(/^NL-[A-Z2-9]{4}$/);
    expect(response.text).toContain("portal.example.com");

    const logPath = resolve(process.cwd(), "data/advisor-pre-bookings.log");
    const logContent = readFileSync(logPath, "utf8");
    expect(logContent).toContain(session.bookingCode);

    const draftDir = resolve(process.cwd(), "data/email-drafts");
    const drafts = readdirSync(draftDir)
      .filter((name) => name.endsWith(".json"))
      .map((name) => readFileSync(resolve(draftDir, name), "utf8"))
      .join("\n");
    expect(drafts).toContain(session.bookingCode!);
    expect(existsSync(draftDir)).toBe(true);
  });
});
