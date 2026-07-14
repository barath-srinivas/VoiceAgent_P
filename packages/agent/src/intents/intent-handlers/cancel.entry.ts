import { Intent } from "@voice-agent/shared";
import { intentEntryState } from "../intent-router.js";

export const CANCEL_ENTRY_STATE = intentEntryState(Intent.CANCEL);

export const CANCEL_IDENTIFY_PROMPT =
  "I can help you cancel a tentative booking. Please share your booking code.";
