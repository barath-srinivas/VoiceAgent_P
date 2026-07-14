import OpenAI from "openai";
import { toFile } from "openai/uploads";
import type { SttAdapter, SttInput } from "./stt-adapter.interface.js";

function sniffAudioFormat(bytes: Uint8Array): { mime: string; ext: string } {
  if (
    bytes.length >= 4 &&
    bytes[0] === 0x1a &&
    bytes[1] === 0x45 &&
    bytes[2] === 0xdf &&
    bytes[3] === 0xa3
  ) {
    return { mime: "audio/webm", ext: "webm" };
  }

  if (
    bytes.length >= 3 &&
    bytes[0] === 0x49 &&
    bytes[1] === 0x44 &&
    bytes[2] === 0x33
  ) {
    return { mime: "audio/mpeg", ext: "mp3" };
  }

  if (bytes.length >= 2 && bytes[0] === 0xff && (bytes[1]! & 0xe0) === 0xe0) {
    return { mime: "audio/mpeg", ext: "mp3" };
  }

  if (
    bytes.length >= 4 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46
  ) {
    return { mime: "audio/wav", ext: "wav" };
  }

  if (
    bytes.length >= 4 &&
    bytes[0] === 0x4f &&
    bytes[1] === 0x67 &&
    bytes[2] === 0x67 &&
    bytes[3] === 0x53
  ) {
    return { mime: "audio/ogg", ext: "ogg" };
  }

  return { mime: "audio/webm", ext: "webm" };
}

export class OpenAiSttAdapter implements SttAdapter {
  constructor(
    private client: OpenAI,
    private model = "gpt-4o-mini-transcribe",
  ) {}

  async transcribe(audio: SttInput): Promise<string> {
    if (typeof audio === "string") {
      return audio;
    }

    let blob: Blob;
    let filename: string;

    if (audio instanceof Blob) {
      blob = audio;
      const ext = blob.type.includes("mpeg")
        ? "mp3"
        : blob.type.includes("wav")
          ? "wav"
          : blob.type.includes("ogg")
            ? "ogg"
            : "webm";
      filename = `turn.${ext}`;
    } else {
      const bytes =
        audio instanceof Uint8Array ? audio : new Uint8Array(audio);
      const { mime, ext } = sniffAudioFormat(bytes);
      blob = new Blob([bytes], { type: mime });
      filename = `turn.${ext}`;
    }

    const file = await toFile(blob, filename, {
      type: blob.type || "audio/webm",
    });
    const result = await this.client.audio.transcriptions.create({
      model: this.model,
      file,
      language: "en",
    });

    return result.text;
  }
}
