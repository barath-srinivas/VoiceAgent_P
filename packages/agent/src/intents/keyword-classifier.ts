import { Intent } from "@voice-agent/shared";

export const INTENT_PATTERNS: Record<Intent, RegExp[]> = {
  [Intent.BOOK_NEW]: [
    /\bbook an?\b/i,
    /\bschedule\b/i,
    /\bappointment\b/i,
    /\bnew booking\b/i,
  ],
  [Intent.RESCHEDULE]: [/reschedule/i, /change.*slot/i, /move.*appointment/i],
  [Intent.CANCEL]: [/\bcancel\b/i, /\bcancel booking\b/i],
  [Intent.WHAT_TO_PREPARE]: [/what.*(bring|prepare|need|documents)/i],
  [Intent.CHECK_AVAILABILITY]: [
    /when.*available/i,
    /availability/i,
    /open slots/i,
    /hours/i,
  ],
  [Intent.UNKNOWN]: [],
};

export function scoreIntent(input: string): {
  intent: Intent;
  score: number;
} {
  let bestIntent = Intent.UNKNOWN;
  let bestScore = 0;

  for (const [intentKey, patterns] of Object.entries(INTENT_PATTERNS)) {
    const intent = intentKey as Intent;
    if (intent === Intent.UNKNOWN) {
      continue;
    }

    const matches = patterns.filter((pattern) => pattern.test(input)).length;
    if (matches > bestScore) {
      bestScore = matches;
      bestIntent = intent;
    }
  }

  return { intent: bestIntent, score: bestScore };
}
