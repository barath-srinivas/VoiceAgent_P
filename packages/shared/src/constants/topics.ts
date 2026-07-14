import {
  ConsultationTopic,
  TOPIC_LABELS,
} from "../enums/consultation-topic.js";

export const CONSULTATION_TOPICS = Object.values(ConsultationTopic);

export { ConsultationTopic, TOPIC_LABELS };

export const TOPIC_LIST_PROMPT = `Which topic would you like to discuss?
1. KYC / Onboarding
2. SIP / Mandates
3. Statements / Tax Docs
4. Withdrawals & Timelines
5. Account Changes / Nominee`;
