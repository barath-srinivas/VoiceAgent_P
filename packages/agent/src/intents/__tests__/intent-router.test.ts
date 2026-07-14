import { describe, expect, it } from "vitest";
import { ConversationState, Intent } from "@voice-agent/shared";
import {
  IntentRouter,
  intentEntryState,
  isIntentSwitchPoint,
} from "../intent-router.js";

describe("IntentRouter", () => {
  const router = new IntentRouter();

  const baseSession = {
    sessionId: "test",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    state: ConversationState.GREET,
    activeIntent: null,
    disclaimerAcknowledged: false,
    topic: null,
    timePreference: null,
    offeredSlots: [],
    selectedSlot: null,
    bookingCode: null,
    secureLinkUrl: null,
    calendarEventId: null,
    timezone: "Asia/Kolkata" as const,
    turnCount: 0,
    lastAgentPrompt: null,
    metadata: {},
  };

  it.each([
    ["I want to book an appointment", Intent.BOOK_NEW, ConversationState.DISCLAIMER],
    ["reschedule my booking", Intent.RESCHEDULE, ConversationState.RESCHEDULE_IDENTIFY],
    ["cancel booking", Intent.CANCEL, ConversationState.CANCEL_IDENTIFY],
    ["what documents should I bring", Intent.WHAT_TO_PREPARE, ConversationState.PREP_TOPIC],
    ["when are you available", Intent.CHECK_AVAILABILITY, ConversationState.AVAIL_QUERY],
  ])("routes %s from GREET", (input, intent, state) => {
    const classification = router.classify(input, baseSession);
    expect(classification.intent).toBe(intent);
    expect(intentEntryState(classification.intent)).toBe(state);
  });

  it("keeps active book-new intent during disclaimer unless explicit switch", () => {
    const session = {
      ...baseSession,
      state: ConversationState.DISCLAIMER,
      activeIntent: Intent.BOOK_NEW,
    };

    expect(router.classify("yes", session).intent).toBe(Intent.BOOK_NEW);
    expect(router.classify("reschedule my booking", session).intent).toBe(
      Intent.RESCHEDULE,
    );
  });

  it("identifies intent switch points", () => {
    expect(isIntentSwitchPoint(ConversationState.GREET)).toBe(true);
    expect(isIntentSwitchPoint(ConversationState.HANDOFF)).toBe(true);
    expect(isIntentSwitchPoint(ConversationState.DISCLAIMER)).toBe(false);
  });
});
