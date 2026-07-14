export enum ConsultationTopic {
  KYC_ONBOARDING = "KYC_ONBOARDING",
  SIP_MANDATES = "SIP_MANDATES",
  STATEMENTS_TAX = "STATEMENTS_TAX",
  WITHDRAWALS_TIMELINES = "WITHDRAWALS_TIMELINES",
  ACCOUNT_CHANGES_NOMINEE = "ACCOUNT_CHANGES_NOMINEE",
}

export const TOPIC_LABELS: Record<ConsultationTopic, string> = {
  [ConsultationTopic.KYC_ONBOARDING]: "KYC / Onboarding",
  [ConsultationTopic.SIP_MANDATES]: "SIP / Mandates",
  [ConsultationTopic.STATEMENTS_TAX]: "Statements / Tax Docs",
  [ConsultationTopic.WITHDRAWALS_TIMELINES]: "Withdrawals & Timelines",
  [ConsultationTopic.ACCOUNT_CHANGES_NOMINEE]: "Account Changes / Nominee",
};
