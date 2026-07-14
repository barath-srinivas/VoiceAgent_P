import type { AppConfig } from "@voice-agent/config";
import OpenAI from "openai";
import { MockSttAdapter } from "./stt/mock-stt.adapter.js";
import { OpenAiSttAdapter } from "./stt/openai-stt.adapter.js";
import type { SttAdapter } from "./stt/stt-adapter.interface.js";
import { MockTtsAdapter } from "./tts/mock-tts.adapter.js";
import { OpenAiTtsAdapter, type OpenAiTtsVoice } from "./tts/openai-tts.adapter.js";
import type { TtsAdapter } from "./tts/tts-adapter.interface.js";

export type CreateVoiceAdaptersOptions = {
  useMock?: boolean;
  apiKey?: string;
  sttModel?: string;
  ttsModel?: string;
  ttsVoice?: OpenAiTtsVoice;
};

export function createVoiceAdapters(
  options: CreateVoiceAdaptersOptions = {},
): { stt: SttAdapter; tts: TtsAdapter } {
  const useMock = options.useMock ?? true;

  if (useMock) {
    return {
      stt: new MockSttAdapter(),
      tts: new MockTtsAdapter(),
    };
  }

  const apiKey = options.apiKey;
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is required when USE_MOCK_OPENAI is false");
  }

  const client = new OpenAI({ apiKey });
  return {
    stt: new OpenAiSttAdapter(client, options.sttModel ?? "gpt-4o-mini-transcribe"),
    tts: new OpenAiTtsAdapter(
      client,
      options.ttsModel ?? "tts-1",
      options.ttsVoice ?? "nova",
    ),
  };
}

export function createVoiceAdaptersFromConfig(config: AppConfig): {
  stt: SttAdapter;
  tts: TtsAdapter;
} {
  return createVoiceAdapters({
    useMock: config.useMockOpenai,
    apiKey: config.openai.apiKey,
    sttModel: config.openai.sttModel,
    ttsModel: config.openai.ttsModel,
    ttsVoice: config.openai.ttsVoice as OpenAiTtsVoice,
  });
}
