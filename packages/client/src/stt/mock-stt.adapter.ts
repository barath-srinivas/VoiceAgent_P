import type { SttAdapter, SttInput } from "./stt-adapter.interface.js";

export class MockSttAdapter implements SttAdapter {
  private queue: string[] = [];

  enqueueTranscript(text: string): void {
    this.queue.push(text);
  }

  async transcribe(audio: SttInput): Promise<string> {
    if (this.queue.length > 0) {
      return this.queue.shift()!;
    }

    if (typeof audio === "string") {
      return audio;
    }

    if (audio instanceof Blob) {
      const text = await audio.text();
      if (text.trim().length > 0) {
        return text;
      }
    }

    if (audio instanceof Uint8Array) {
      return new TextDecoder().decode(audio);
    }

    if (audio instanceof ArrayBuffer) {
      return new TextDecoder().decode(new Uint8Array(audio));
    }

    return "";
  }
}
