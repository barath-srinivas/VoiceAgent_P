import { describe, expect, it } from "vitest";
import { ConversationState, ConsultationTopic } from "@voice-agent/shared";
import {
  TransitionAction,
  resolveBookNewTransition,
} from "@voice-agent/agent";

describe("resolveBookNewTransition", () => {
  it("GREET → DISCLAIMER on session start", () => {
    expect(
      resolveBookNewTransition(
        ConversationState.GREET,
        TransitionAction.ADVANCE,
      ),
    ).toBe(ConversationState.DISCLAIMER);
  });

  it("DISCLAIMER + ack → TOPIC", () => {
    expect(
      resolveBookNewTransition(
        ConversationState.DISCLAIMER,
        TransitionAction.ADVANCE,
      ),
    ).toBe(ConversationState.TOPIC);
  });

  it("DISCLAIMER + no ack → DISCLAIMER", () => {
    expect(
      resolveBookNewTransition(
        ConversationState.DISCLAIMER,
        TransitionAction.STAY,
      ),
    ).toBe(ConversationState.DISCLAIMER);
  });

  it("TOPIC + valid → TIME_PREF", () => {
    expect(
      resolveBookNewTransition(
        ConversationState.TOPIC,
        TransitionAction.ADVANCE,
      ),
    ).toBe(ConversationState.TIME_PREF);
  });

  it("TOPIC + invalid → TOPIC", () => {
    expect(
      resolveBookNewTransition(
        ConversationState.TOPIC,
        TransitionAction.STAY,
      ),
    ).toBe(ConversationState.TOPIC);
  });

  it("TIME_PREF + parsed → OFFER_SLOTS", () => {
    expect(
      resolveBookNewTransition(
        ConversationState.TIME_PREF,
        TransitionAction.ADVANCE,
      ),
    ).toBe(ConversationState.OFFER_SLOTS);
  });

  it("OFFER_SLOTS + slot pick → CONFIRM", () => {
    expect(
      resolveBookNewTransition(
        ConversationState.OFFER_SLOTS,
        TransitionAction.ADVANCE,
      ),
    ).toBe(ConversationState.CONFIRM);
  });

  it("OFFER_SLOTS + neither → TIME_PREF", () => {
    expect(
      resolveBookNewTransition(
        ConversationState.OFFER_SLOTS,
        TransitionAction.RETRY,
      ),
    ).toBe(ConversationState.TIME_PREF);
  });

  it("OFFER_SLOTS + no slots → WAITLIST", () => {
    expect(
      resolveBookNewTransition(
        ConversationState.OFFER_SLOTS,
        TransitionAction.BRANCH_WAITLIST,
      ),
    ).toBe(ConversationState.WAITLIST);
  });

  it("CONFIRM + yes → ORCHESTRATE", () => {
    expect(
      resolveBookNewTransition(
        ConversationState.CONFIRM,
        TransitionAction.ADVANCE,
      ),
    ).toBe(ConversationState.ORCHESTRATE);
  });

  it("CONFIRM + no → OFFER_SLOTS", () => {
    expect(
      resolveBookNewTransition(
        ConversationState.CONFIRM,
        TransitionAction.RETRY,
      ),
    ).toBe(ConversationState.OFFER_SLOTS);
  });

  it("ORCHESTRATE → HANDOFF", () => {
    expect(
      resolveBookNewTransition(
        ConversationState.ORCHESTRATE,
        TransitionAction.ADVANCE,
      ),
    ).toBe(ConversationState.HANDOFF);
  });

  it("RESCHEDULE_FETCH + found → TIME_PREF", () => {
    expect(
      resolveBookNewTransition(
        ConversationState.RESCHEDULE_FETCH,
        TransitionAction.ADVANCE,
      ),
    ).toBe(ConversationState.TIME_PREF);
  });
});
