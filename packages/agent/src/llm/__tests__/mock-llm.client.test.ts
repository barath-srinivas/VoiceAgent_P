import { describe, expect, it } from "vitest";
import { ConsultationTopic } from "@voice-agent/shared";
import {
  extractBookingCodeFromText,
  extractSlotChoiceFromText,
  extractTimePreferenceFromText,
  extractTopicFromText,
  MockLlmClient,
} from "../mock-llm.client.js";

const session = {
  sessionId: "test",
  createdAt: "",
  updatedAt: "",
  state: "TOPIC",
  activeIntent: null,
  disclaimerAcknowledged: true,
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
} as const;

describe("mock LLM extraction parsers", () => {
  it("extracts topic from free-form speech", () => {
    const result = extractTopicFromText(
      "I need help with tax statements",
      session,
    );

    expect(result.topic).toBe(ConsultationTopic.STATEMENTS_TAX);
    expect(result.confidence).toBeGreaterThanOrEqual(0.6);
    expect(result.needsClarification).toBe(false);
  });

  it("flags ambiguous topics for clarification", () => {
    const result = extractTopicFromText("something random", session);

    expect(result.topic).toBeNull();
    expect(result.needsClarification).toBe(true);
  });

  it("extracts time preference windows", () => {
    const result = extractTimePreferenceFromText("tomorrow morning");

    expect(result.date).toBe("tomorrow");
    expect(result.window).toBe("morning");
    expect(result.confidence).toBeGreaterThanOrEqual(0.6);
  });

  it("understands slot choice from natural phrasing", () => {
    const offeredSlots = [
      {
        id: "slot-1",
        start: "",
        end: "",
        label: "Tuesday 1 Jul, 10:00–11:00 IST",
        available: true,
      },
      {
        id: "slot-2",
        start: "",
        end: "",
        label: "Friday 4 Jul, 14:00–15:00 IST",
        available: true,
      },
    ];

    expect(extractSlotChoiceFromText("the first one", offeredSlots)).toEqual({
      choice: 1,
      confidence: 0.9,
    });

    expect(
      extractSlotChoiceFromText("Tuesday morning option", offeredSlots).choice,
    ).toBe(1);
  });

  it("extracts booking codes", () => {
    expect(extractBookingCodeFromText("my code is NL-A742")).toEqual({
      code: "NL-A742",
    });
  });
});

describe("MockLlmClient", () => {
  it("implements LlmClient without network calls", async () => {
    const llm = new MockLlmClient();

    const topic = await llm.extractTopic("sip mandates", session);
    expect(topic.topic).toBe(ConsultationTopic.SIP_MANDATES);

    const phrased = await llm.phraseResponse("topic_prompt", {
      template: "Which topic?",
    });
    expect(phrased).toBe("Which topic?");
  });
});
