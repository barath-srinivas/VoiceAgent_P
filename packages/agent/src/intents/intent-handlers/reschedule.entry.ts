import { Intent } from "@voice-agent/shared";
import { intentEntryState } from "../intent-router.js";

export const RESCHEDULE_ENTRY_STATE = intentEntryState(Intent.RESCHEDULE);

export const RESCHEDULE_IDENTIFY_PROMPT =
  "I can help you reschedule. Please share your booking code, for example NL-A742.";
