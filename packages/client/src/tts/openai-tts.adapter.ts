import OpenAI from "openai";
import type { TtsAdapter } from "./tts-adapter.interface.js";
import { formatTextForSpeech } from "./format-for-speech.js";

export type OpenAiTtsVoice = "nova" | "shimmer" | "alloy" | "echo" | "fable" | "onyx";

export class OpenAiTtsAdapter implements TtsAdapter {
  constructor(
    private client: OpenAI,
    private model = "tts-1",
    private voice: OpenAiTtsVoice = "nova",
  ) {}

  async synthesize(text: string): Promise<ArrayBuffer> {
    const spoken = formatTextForSpeech(text);
    const response = await this.client.audio.speech.create({
      model: this.model,
      voice: this.voice,
      input: spoken,
    });

    return response.arrayBuffer();
  }
}
