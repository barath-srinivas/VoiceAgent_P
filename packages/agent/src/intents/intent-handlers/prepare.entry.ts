import { Intent } from "@voice-agent/shared";
import { TOPIC_LIST_PROMPT } from "@voice-agent/shared";
import { intentEntryState } from "../intent-router.js";

export const PREPARE_ENTRY_STATE = intentEntryState(Intent.WHAT_TO_PREPARE);

export const PREP_TOPIC_PROMPT = `I can share what to prepare for your consultation. ${TOPIC_LIST_PROMPT}`;
