import { BOOKING_CODE_PATTERN } from "@voice-agent/shared";
import { IstFormatter } from "@voice-agent/domain";

const istFormatter = new IstFormatter();

export function formatTextForSpeech(text: string): string {
  return text.replace(BOOKING_CODE_PATTERN, (code) =>
    istFormatter.formatForSpeech(code),
  );
}
