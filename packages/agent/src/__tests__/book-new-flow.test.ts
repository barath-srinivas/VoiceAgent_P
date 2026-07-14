import { describe, expect, it } from "vitest";
import {
  ConsultationTopic,
  ConversationState,
} from "@voice-agent/shared";
import {
  createDialogueManager,
  matchTopic,
  parseTimePreference,
} from "@voice-agent/agent";
import { createMockCalendarService } from "@voice-agent/domain";

describe("book-new dialogue flow", () => {
  it("runs full book-new flow with scripted inputs", async () => {
    const dm = createDialogueManager({ useConfig: false });
    let { session, response } = await dm.startSession();

    expect(session.state).toBe(ConversationState.DISCLAIMER);
    expect(response.text).toContain("Welcome");

    ({ session, response } = await dm.processTurn(session.sessionId, "yes"));
    expect(session.state).toBe(ConversationState.TOPIC);
    expect(session.disclaimerAcknowledged).toBe(true);
    expect(response.text).toContain("Which topic");

    ({ session, response } = await dm.processTurn(session.sessionId, "1"));
    expect(session.state).toBe(ConversationState.TIME_PREF);
    expect(session.topic).toBe(ConsultationTopic.KYC_ONBOARDING);

    ({ session, response } = await dm.processTurn(
      session.sessionId,
      "tomorrow morning",
    ));
    expect(session.state).toBe(ConversationState.OFFER_SLOTS);
    expect(session.timePreference?.window).toBe("morning");
    expect(session.offeredSlots).toHaveLength(2);
    expect(response.text).toContain("IST");

    ({ session, response } = await dm.processTurn(session.sessionId, "1"));
    expect(session.state).toBe(ConversationState.CONFIRM);
    expect(session.selectedSlot?.label).toContain("IST");
    expect(response.text).toContain(session.selectedSlot!.label);

    ({ session, response } = await dm.processTurn(session.sessionId, "yes"));
    expect(session.state).toBe(ConversationState.HANDOFF);
    expect(session.bookingCode).toMatch(/^NL-[A-Z2-9]{4}$/);
    expect(response.text).toContain("dash");
    expect(response.text).toContain("portal.example.com");
    expect(session.secureLinkUrl).toContain(session.bookingCode!);
  });

  it("accepts disclaimer acknowledgement with speech punctuation", async () => {
    const dm = createDialogueManager({ useConfig: false });
    let { session } = await dm.startSession();

    ({ session } = await dm.processTurn(session.sessionId, "Yes."));
    expect(session.state).toBe(ConversationState.TOPIC);
    expect(session.disclaimerAcknowledged).toBe(true);
  });

  it("disclaimer gate blocks topic until acknowledged", async () => {
    const dm = createDialogueManager({ useConfig: false });
    let { session } = await dm.startSession();

    ({ session } = await dm.processTurn(session.sessionId, "KYC onboarding"));
    expect(session.state).toBe(ConversationState.DISCLAIMER);
    expect(session.disclaimerAcknowledged).toBe(false);
    expect(session.topic).toBeNull();
  });

  it("invalid topic reprompts with list", async () => {
    const dm = createDialogueManager({ useConfig: false });
    let { session, response } = await dm.startSession();

    await dm.processTurn(session.sessionId, "yes");
    ({ session, response } = await dm.processTurn(
      session.sessionId,
      "something random",
    ));

    expect(session.state).toBe(ConversationState.TOPIC);
    expect(response.text).toContain("KYC / Onboarding");
    expect(response.text).toContain("didn't catch");
  });

  it("confirm step repeats IST slot label", async () => {
    const dm = createDialogueManager({ useConfig: false });
    let { session, response } = await dm.startSession();

    await dm.processTurn(session.sessionId, "yes");
    await dm.processTurn(session.sessionId, "2");
    await dm.processTurn(session.sessionId, "Friday afternoon");
    ({ session, response } = await dm.processTurn(session.sessionId, "2"));

    expect(session.state).toBe(ConversationState.CONFIRM);
    expect(session.selectedSlot?.label).toContain("IST");
    expect(session.selectedSlot?.label).toContain("Friday");
    expect(response.text).toContain(session.selectedSlot!.label);
    expect(response.text).toContain("SIP / Mandates");
  });

  it("branches to waitlist when no slots are available", async () => {
    const dm = createDialogueManager({
      useConfig: false,
      emptyMode: true,
    });
    let { session, response } = await dm.startSession();

    await dm.processTurn(session.sessionId, "yes");
    await dm.processTurn(session.sessionId, "3");
    ({ session, response } = await dm.processTurn(
      session.sessionId,
      "tomorrow",
    ));

    expect(session.state).toBe(ConversationState.HANDOFF_WAITLIST);
    expect(session.bookingCode).toMatch(/^NL-[A-Z2-9]{4}$/);
    expect(session.secureLinkUrl).toContain(session.bookingCode!);
    expect(response.text).toContain("waitlist");
    expect(response.text).toContain("dash");
  });

  it("returns to time preference when neither slot works", async () => {
    const dm = createDialogueManager({ useConfig: false });
    let { session } = await dm.startSession();

    await dm.processTurn(session.sessionId, "yes");
    await dm.processTurn(session.sessionId, "4");
    await dm.processTurn(session.sessionId, "Monday evening");
    ({ session } = await dm.processTurn(session.sessionId, "neither"));

    expect(session.state).toBe(ConversationState.TIME_PREF);
    expect(session.offeredSlots).toEqual([]);
    expect(session.selectedSlot).toBeNull();
  });

  it("offers ranked calendar slots instead of hardcoded stubs", async () => {
    const calendar = createMockCalendarService({
      referenceDate: new Date("2026-06-29T06:00:00.000Z"),
    });
    const dm = createDialogueManager({ useConfig: false, calendar });
    let { session } = await dm.startSession();

    await dm.processTurn(session.sessionId, "yes");
    await dm.processTurn(session.sessionId, "1");
    ({ session } = await dm.processTurn(
      session.sessionId,
      "Friday afternoon",
    ));

    expect(session.offeredSlots).toHaveLength(2);
    expect(session.offeredSlots[0]?.id).toBe("slot-004");
    expect(session.offeredSlots[0]?.label).toContain("Friday");
  });
});

describe("parsers", () => {
  it("matches topics by number and keyword", () => {
    expect(matchTopic("1")).toBe(ConsultationTopic.KYC_ONBOARDING);
    expect(matchTopic("sip mandates")).toBe(ConsultationTopic.SIP_MANDATES);
    expect(matchTopic("random")).toBeNull();
  });

  it("parses time preference windows", () => {
    expect(parseTimePreference("tomorrow morning")).toEqual({
      rawText: "tomorrow morning",
      window: "morning",
      date: "tomorrow",
    });
  });
});
