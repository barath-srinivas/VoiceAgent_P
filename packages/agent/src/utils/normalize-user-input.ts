/** Strip punctuation and collapse whitespace for intent/ack matching. */
export function normalizeForMatching(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s']/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const DISCLAIMER_ACK_EXACT =
  /^(yes|yeah|yep|yup|ok|okay|sure|agree|understood|correct|right)$/;

const DISCLAIMER_ACK_PHRASES = [
  "i understand",
  "i agree",
  "that's right",
  "that is right",
  "sounds good",
  "go ahead",
  "yes please",
  "of course",
];

export function isDisclaimerAcknowledgment(input: string): boolean {
  const normalized = normalizeForMatching(input);

  if (DISCLAIMER_ACK_EXACT.test(normalized)) {
    return true;
  }

  if (DISCLAIMER_ACK_PHRASES.some((phrase) => normalized === phrase)) {
    return true;
  }

  if (
    /^(yes|yeah|yep|yup|ok|okay|sure)\s+(i\s+)?(understand|agree)$/.test(
      normalized,
    )
  ) {
    return true;
  }

  return false;
}

const CONFIRM_YES =
  /^(yes|yeah|yep|yup|correct|that's right|that is right|confirm|sure|ok|okay)$/;
const CONFIRM_NO = /^(no|nope|change|different|not really)$/;

export function isConfirmYes(input: string): boolean {
  return CONFIRM_YES.test(normalizeForMatching(input));
}

export function isConfirmNo(input: string): boolean {
  return CONFIRM_NO.test(normalizeForMatching(input));
}
