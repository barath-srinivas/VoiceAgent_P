import { describe, expect, it } from "vitest";
import { ConversationState } from "@voice-agent/shared";
import { PII_REDIRECT_MESSAGE } from "@voice-agent/shared";
import { ComplianceGuard } from "../compliance-guard.js";
import { ADVICE_REFUSAL_MESSAGE } from "../../constants/compliance-messages.js";
import type { CallSession } from "@voice-agent/shared";

function createSession(
  overrides: Partial<CallSession> = {},
): CallSession {
  return {
    sessionId: "test",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    state: ConversationState.DISCLAIMER,
    activeIntent: null,
    disclaimerAcknowledged: false,
    topic: null,
    timePreference: null,
    offeredSlots: [],
    selectedSlot: null,
    bookingCode: null,
    secureLinkUrl: null,
    calendarEventId: null,
    timezone: "Asia/Kolkata",
    turnCount: 0,
    lastAgentPrompt: null,
    metadata: {},
    ...overrides,
  };
}

describe("ComplianceGuard", () => {
  const guard = new ComplianceGuard();

  it("blocks phone and email patterns with redirect message", () => {
    expect(guard.checkUserInput("9876543210", createSession()).allowed).toBe(
      false,
    );
    expect(guard.checkUserInput("9876543210", createSession()).response).toBe(
      PII_REDIRECT_MESSAGE,
    );
    expect(
      guard.checkUserInput("user@example.com", createSession()).response,
    ).toBe(PII_REDIRECT_MESSAGE);
  });

  it("blocks investment advice with educational link offer", () => {
    const result = guard.checkUserInput(
      "which fund should I buy",
      createSession(),
    );

    expect(result.allowed).toBe(false);
    expect(result.response).toBe(ADVICE_REFUSAL_MESSAGE);
    expect(result.offerEducationalLinks).toBe(true);
  });

  it("enforces disclaimer gate before topic selection", () => {
    expect(
      guard.enforceDisclaimerGate(
        createSession({
          state: ConversationState.TOPIC,
          disclaimerAcknowledged: false,
        }),
      ),
    ).toBe(false);
    expect(
      guard.enforceDisclaimerGate(
        createSession({
          state: ConversationState.TOPIC,
          disclaimerAcknowledged: true,
        }),
      ),
    ).toBe(true);
  });

  it("blocks PII in agent output", () => {
    const result = guard.checkAgentOutput("Your email is user@example.com");
    expect(result.allowed).toBe(false);
    expect(result.response).toContain("BLOCKED");
  });
});
