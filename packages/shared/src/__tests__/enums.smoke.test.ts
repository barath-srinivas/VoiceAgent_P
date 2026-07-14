import { describe, expect, it } from "vitest";
import {
  BookingStatus,
  ConsultationTopic,
  ConversationState,
  Intent,
  TOPIC_LABELS,
  CONSULTATION_TOPICS,
  PII_PATTERNS,
  ADVICE_KEYWORDS,
  DISCLAIMERS,
} from "../index.js";

describe("shared enums smoke test", () => {
  it("exports all conversation states", () => {
    expect(ConversationState.GREET).toBe("GREET");
    expect(ConversationState.DISCLAIMER).toBe("DISCLAIMER");
    expect(ConversationState.HANDOFF).toBe("HANDOFF");
    expect(ConversationState.CLOSED).toBe("CLOSED");
  });

  it("exports consultation topics with labels", () => {
    expect(CONSULTATION_TOPICS).toHaveLength(5);
    expect(TOPIC_LABELS[ConsultationTopic.KYC_ONBOARDING]).toBe(
      "KYC / Onboarding",
    );
  });

  it("exports booking statuses and intents", () => {
    expect(BookingStatus.TENTATIVE).toBe("tentative");
    expect(Intent.BOOK_NEW).toBe("book_new");
    expect(Intent.UNKNOWN).toBe("unknown");
  });

  it("exports compliance constants", () => {
    expect(PII_PATTERNS.length).toBeGreaterThan(0);
    expect(ADVICE_KEYWORDS.length).toBeGreaterThan(0);
    expect(DISCLAIMERS.main).toContain("not investment advice");
  });
});
