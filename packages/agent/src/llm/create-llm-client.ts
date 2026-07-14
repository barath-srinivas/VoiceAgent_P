import type { AppConfig } from "@voice-agent/config";
import type { LlmClient } from "./llm-client.interface.js";
import { MockLlmClient } from "./mock-llm.client.js";
import { OpenAiLlmClient } from "./openai-llm.client.js";

export type CreateLlmClientOptions = {
  useMock?: boolean;
  apiKey?: string;
  model?: string;
};

export function createLlmClient(
  options: CreateLlmClientOptions = {},
): LlmClient {
  const useMock = options.useMock ?? true;

  if (useMock) {
    return new MockLlmClient();
  }

  const apiKey = options.apiKey;
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is required when USE_MOCK_OPENAI is false");
  }

  return new OpenAiLlmClient(apiKey, options.model ?? "gpt-4o-mini");
}

export function createLlmClientFromConfig(config: AppConfig): LlmClient {
  return createLlmClient({
    useMock: config.useMockOpenai,
    apiKey: config.openai.apiKey,
    model: config.openai.llmModel,
  });
}
