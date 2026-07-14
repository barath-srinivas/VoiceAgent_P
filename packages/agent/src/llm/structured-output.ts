import { z } from "zod";
import { ConsultationTopic } from "@voice-agent/shared";

export const TopicSchema = z.object({
  topic: z
    .enum([
      ConsultationTopic.KYC_ONBOARDING,
      ConsultationTopic.SIP_MANDATES,
      ConsultationTopic.STATEMENTS_TAX,
      ConsultationTopic.WITHDRAWALS_TIMELINES,
      ConsultationTopic.ACCOUNT_CHANGES_NOMINEE,
    ])
    .nullable(),
  confidence: z.number().min(0).max(1),
  needsClarification: z.boolean(),
});

export const TimePreferenceSchema = z.object({
  date: z.string().nullable(),
  window: z.enum(["morning", "afternoon", "evening"]).nullable(),
  confidence: z.number().min(0).max(1),
});

export const SlotChoiceSchema = z.object({
  choice: z.union([z.literal(1), z.literal(2), z.literal("neither")]).nullable(),
  confidence: z.number().min(0).max(1),
});

export const BookingCodeSchema = z.object({
  code: z.string().nullable(),
});

export const PhrasingSchema = z.object({
  text: z.string().min(1),
});

export const TOPIC_JSON_SCHEMA = {
  name: "topic_extraction",
  strict: true,
  schema: {
    type: "object",
    properties: {
      topic: {
        type: ["string", "null"],
        enum: [
          ConsultationTopic.KYC_ONBOARDING,
          ConsultationTopic.SIP_MANDATES,
          ConsultationTopic.STATEMENTS_TAX,
          ConsultationTopic.WITHDRAWALS_TIMELINES,
          ConsultationTopic.ACCOUNT_CHANGES_NOMINEE,
          null,
        ],
      },
      confidence: { type: "number", minimum: 0, maximum: 1 },
      needsClarification: { type: "boolean" },
    },
    required: ["topic", "confidence", "needsClarification"],
    additionalProperties: false,
  },
} as const;

export const TIME_PREF_JSON_SCHEMA = {
  name: "time_preference_extraction",
  strict: true,
  schema: {
    type: "object",
    properties: {
      date: { type: ["string", "null"] },
      window: {
        type: ["string", "null"],
        enum: ["morning", "afternoon", "evening", null],
      },
      confidence: { type: "number", minimum: 0, maximum: 1 },
    },
    required: ["date", "window", "confidence"],
    additionalProperties: false,
  },
} as const;

export const SLOT_CHOICE_JSON_SCHEMA = {
  name: "slot_choice_extraction",
  strict: true,
  schema: {
    type: "object",
    properties: {
      choice: {
        type: ["number", "string", "null"],
        enum: [1, 2, "neither", null],
      },
      confidence: { type: "number", minimum: 0, maximum: 1 },
    },
    required: ["choice", "confidence"],
    additionalProperties: false,
  },
} as const;

export const BOOKING_CODE_JSON_SCHEMA = {
  name: "booking_code_extraction",
  strict: true,
  schema: {
    type: "object",
    properties: {
      code: { type: ["string", "null"] },
    },
    required: ["code"],
    additionalProperties: false,
  },
} as const;

export const PHRASING_JSON_SCHEMA = {
  name: "phrasing_response",
  strict: true,
  schema: {
    type: "object",
    properties: {
      text: { type: "string" },
    },
    required: ["text"],
    additionalProperties: false,
  },
} as const;
