export const BOOKING_CODE_PATTERN = /\b([A-Z]{2}-[A-HJ-NP-Z2-9]{4})\b/;

export function extractBookingCode(input: string): string | null {
  const match = input.toUpperCase().match(BOOKING_CODE_PATTERN);
  return match?.[1] ?? null;
}
