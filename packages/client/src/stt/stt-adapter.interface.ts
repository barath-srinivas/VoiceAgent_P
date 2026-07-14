export type SttInput = Blob | ArrayBuffer | Uint8Array | string;

export interface SttAdapter {
  transcribe(audio: SttInput): Promise<string>;
}
