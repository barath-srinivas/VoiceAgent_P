export interface TtsAdapter {
  synthesize(text: string): Promise<ArrayBuffer>;
}
