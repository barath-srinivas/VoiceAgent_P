import OpenAI from "openai";
import type { CallSession, Slot } from "@voice-agent/shared";
import type {
  BookingCodeExtraction,
  LlmClient,
  ResponseTemplate,
  SlotChoiceExtraction,
  TimePreferenceExtraction,
  TopicExtraction,
} from "./llm-client.interface.js";
import {
  BookingCodeSchema,
  BOOKING_CODE_JSON_SCHEMA,
  PHRASING_JSON_SCHEMA,
  PhrasingSchema,
  SlotChoiceSchema,
  SLOT_CHOICE_JSON_SCHEMA,
  TimePreferenceSchema,
  TIME_PREF_JSON_SCHEMA,
  TopicSchema,
  TOPIC_JSON_SCHEMA,
} from "./structured-output.js";
import {
  EXTRACT_SLOT_CHOICE_PROMPT,
  EXTRACT_TIME_PREF_PROMPT,
  EXTRACT_TOPIC_PROMPT,
  PHRASING_PROMPT,
  SYSTEM_PROMPT,
} from "./prompt-loader.js";

type JsonSchemaFormat = {
  type: "json_schema";
  json_schema: {
    name: string;
    strict: boolean;
    schema: Record<string, unknown>;
  };
};

export class OpenAiLlmClient implements LlmClient {
  private client: OpenAI;

  constructor(
    apiKey: string,
    private model = "gpt-4o-mini",
  ) {
    this.client = new OpenAI({ apiKey });
  }

  async extractTopic(
    input: string,
    _session: CallSession,
  ): Promise<TopicExtraction> {
    return this.structuredCall(
      [
        { role: "system", content: `${SYSTEM_PROMPT}\n\n${EXTRACT_TOPIC_PROMPT}` },
        { role: "user", content: `Extract topic from: "${input}"` },
      ],
      TOPIC_JSON_SCHEMA,
      TopicSchema,
    );
  }

  async extractTimePreference(input: string): Promise<TimePreferenceExtraction> {
    return this.structuredCall(
      [
        {
          role: "system",
          content: `${SYSTEM_PROMPT}\n\n${EXTRACT_TIME_PREF_PROMPT}`,
        },
        { role: "user", content: `Extract time preference from: "${input}"` },
      ],
      TIME_PREF_JSON_SCHEMA,
      TimePreferenceSchema,
    );
  }

  async extractSlotChoice(
    input: string,
    offeredSlots: Slot[],
  ): Promise<SlotChoiceExtraction> {
    const slotContext = offeredSlots
      .map((slot, index) => `Option ${index + 1}: ${slot.label}`)
      .join("\n");

    return this.structuredCall(
      [
        {
          role: "system",
          content: `${SYSTEM_PROMPT}\n\n${EXTRACT_SLOT_CHOICE_PROMPT}`,
        },
        {
          role: "user",
          content: `Offered slots:\n${slotContext}\n\nCaller said: "${input}"`,
        },
      ],
      SLOT_CHOICE_JSON_SCHEMA,
      SlotChoiceSchema,
    );
  }

  async extractBookingCode(input: string): Promise<BookingCodeExtraction> {
    return this.structuredCall(
      [
        {
          role: "system",
          content: `${SYSTEM_PROMPT}\n\nExtract booking codes in format XX-XXXX (e.g. NL-A742). Return null if none found.`,
        },
        { role: "user", content: `Extract booking code from: "${input}"` },
      ],
      BOOKING_CODE_JSON_SCHEMA,
      BookingCodeSchema,
    );
  }

  async phraseResponse(
    template: ResponseTemplate,
    context: Record<string, unknown>,
  ): Promise<string> {
    const templateText =
      typeof context.template === "string"
        ? context.template
        : typeof context.text === "string"
          ? context.text
          : "";

    const result = await this.structuredCall(
      [
        { role: "system", content: `${SYSTEM_PROMPT}\n\n${PHRASING_PROMPT}` },
        {
          role: "user",
          content: `Template key: ${template}\nTemplate:\n${templateText}`,
        },
      ],
      PHRASING_JSON_SCHEMA,
      PhrasingSchema,
    );

    return result.text;
  }

  private async structuredCall<T>(
    messages: OpenAI.Chat.ChatCompletionMessageParam[],
    jsonSchema: JsonSchemaFormat["json_schema"],
    schema: { parse: (value: unknown) => T },
  ): Promise<T> {
    const response = await this.client.chat.completions.create({
      model: this.model,
      messages,
      response_format: {
        type: "json_schema",
        json_schema: jsonSchema,
      },
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error("OpenAI returned empty structured output");
    }

    return schema.parse(JSON.parse(content));
  }
}
