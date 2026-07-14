import type { TtsAdapter } from "./tts-adapter.interface.js";

export class MockTtsAdapter implements TtsAdapter {
  readonly spoken: string[] = [];

  async synthesize(text: string): Promise<ArrayBuffer> {
    this.spoken.push(text);
    return new ArrayBuffer(0);
  }
}
