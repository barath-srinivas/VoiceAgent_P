export enum Intent {
  BOOK_NEW = "book_new",
  RESCHEDULE = "reschedule",
  CANCEL = "cancel",
  WHAT_TO_PREPARE = "what_to_prepare",
  CHECK_AVAILABILITY = "check_availability",
  UNKNOWN = "unknown",
}

export interface IntentClassification {
  intent: Intent;
  confidence: number;
  entities: Record<string, unknown>;
}
