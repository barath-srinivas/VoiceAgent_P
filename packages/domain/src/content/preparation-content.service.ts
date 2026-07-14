import { ConsultationTopic } from "@voice-agent/shared";
import { EDUCATIONAL_LINKS } from "./educational-links.js";

export type PreparationGuide = {
  topic: ConsultationTopic;
  items: string[];
  educationalLinks: string[];
};

const PREP_CONTENT: Record<ConsultationTopic, string[]> = {
  [ConsultationTopic.KYC_ONBOARDING]: [
    "Government-issued photo ID",
    "Address proof",
    "Cancelled cheque or bank statement",
  ],
  [ConsultationTopic.SIP_MANDATES]: [
    "Bank mandate form if available",
    "SIP registration details",
    "Cancelled cheque",
  ],
  [ConsultationTopic.STATEMENTS_TAX]: [
    "Annual statements",
    "Capital gains summary if available",
    "Previous tax year records",
  ],
  [ConsultationTopic.WITHDRAWALS_TIMELINES]: [
    "Withdrawal request reference if any",
    "Bank account proof",
  ],
  [ConsultationTopic.ACCOUNT_CHANGES_NOMINEE]: [
    "Nominee details draft",
    "Identity proof for nominee",
    "Relationship proof",
  ],
};

export class PreparationContentService {
  getForTopic(topic: ConsultationTopic): PreparationGuide {
    return {
      topic,
      items: PREP_CONTENT[topic],
      educationalLinks: EDUCATIONAL_LINKS[topic],
    };
  }

  formatResponse(topic: ConsultationTopic, topicLabel: string): string {
    const guide = this.getForTopic(topic);
    const items = guide.items
      .map((item, index) => `${index + 1}. ${item}`)
      .join("\n");
    const links = guide.educationalLinks.join(" and ");

    return `For ${topicLabel}, please bring:\n${items}\n\nEducational resources: ${links}\n\nThis is general educational guidance only, not investment advice.`;
  }
}
