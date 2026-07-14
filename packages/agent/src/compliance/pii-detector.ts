import { PII_PATTERNS } from "@voice-agent/shared";

export interface PiiDetectionResult {
  detected: boolean;
  type?: "pii";
  pattern?: string;
}

export class PiiDetector {
  detect(text: string): PiiDetectionResult {
    for (const pattern of PII_PATTERNS) {
      if (pattern.test(text)) {
        return { detected: true, type: "pii", pattern: pattern.source };
      }
    }

    return { detected: false };
  }
}
