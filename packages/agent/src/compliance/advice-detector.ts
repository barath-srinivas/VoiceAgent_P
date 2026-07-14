import { ADVICE_KEYWORDS } from "@voice-agent/shared";

export class AdviceDetector {
  detect(text: string): boolean {
    const lower = text.toLowerCase();
    return ADVICE_KEYWORDS.some((keyword) => lower.includes(keyword));
  }
}
