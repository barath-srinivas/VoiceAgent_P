import { ConsultationTopic } from "@voice-agent/shared";

export const EDUCATIONAL_LINKS: Record<ConsultationTopic, string[]> = {
  [ConsultationTopic.KYC_ONBOARDING]: [
    "https://example.com/education/kyc-onboarding",
  ],
  [ConsultationTopic.SIP_MANDATES]: [
    "https://example.com/education/sip-mandates",
  ],
  [ConsultationTopic.STATEMENTS_TAX]: [
    "https://example.com/education/tax-documents",
  ],
  [ConsultationTopic.WITHDRAWALS_TIMELINES]: [
    "https://example.com/education/withdrawals",
  ],
  [ConsultationTopic.ACCOUNT_CHANGES_NOMINEE]: [
    "https://example.com/education/nominee-changes",
  ],
};
